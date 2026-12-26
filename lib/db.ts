import path from "node:path";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { JSONFilePreset } from "lowdb/node";
import type { Low } from "lowdb";
import { connection } from "next/server";
import {
  DEFAULT_PAGE_TITLE,
  DEFAULT_ROW_COLORS,
  DEFAULT_TEXT_COLORS,
  emptyGameProgress,
  type BoardData,
  type GameAction,
  type GameProgress,
  type Player,
} from "./types";
import { seedData } from "./seed";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

let dbPromise: Promise<Low<BoardData>> | null = null;
let writeQueue: Promise<void> = Promise.resolve();
const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({
  region: process.env.DYNAMODB_REGION,
}));

function dynamoTable(): string | undefined {
  const table = process.env.DYNAMODB_TABLE;
  if (table && !process.env.DYNAMODB_REGION) {
    throw new Error("DYNAMODB_REGION must be set when using DynamoDB.");
  }
  return table;
}

async function readDynamoBoard(table: string): Promise<{ data: BoardData; version: number }> {
  const result = await dynamo.send(new GetCommand({
    TableName: table,
    Key: { id: "board" },
    ConsistentRead: true,
  }));
  if (!result.Item || !result.Item.data || !Number.isSafeInteger(result.Item.version)) {
    throw new Error("DynamoDB board is missing or invalid. Run the migration before starting the app.");
  }
  return { data: result.Item.data as BoardData, version: result.Item.version as number };
}

function getDb(): Promise<Low<BoardData>> {
  if (!dbPromise) {
    dbPromise = JSONFilePreset<BoardData>(DB_PATH, seedData);
  }
  return dbPromise;
}

export async function readBoard(): Promise<BoardData> {
  await connection();
  const table = dynamoTable();
  let data: BoardData;
  if (table) {
    ({ data } = await readDynamoBoard(table));
  } else {
    const db = await getDb();
    await db.read();
    data = db.data;
  }
  return normalizeBoard(data);
}

function normalizeBoard(data: BoardData): BoardData {
  return {
    ...data,
    title: data.title ?? DEFAULT_PAGE_TITLE,
    players: data.players ?? [],
    gameProgress: data.gameProgress ?? emptyGameProgress(),
    rowColors: { ...DEFAULT_ROW_COLORS, ...data.rowColors },
    textColors: { ...DEFAULT_TEXT_COLORS, ...data.textColors },
    roundMode: data.roundMode ?? "single",
  };
}

async function mutateBoard<T>(mutate: (data: BoardData) => T): Promise<T> {
  const table = dynamoTable();
  if (table) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await readDynamoBoard(table);
      const data = normalizeBoard(current.data);
      const result = mutate(data);
      try {
        await dynamo.send(new PutCommand({
          TableName: table,
          Item: { id: "board", version: current.version + 1, data },
          ConditionExpression: "#version = :version",
          ExpressionAttributeNames: { "#version": "version" },
          ExpressionAttributeValues: { ":version": current.version },
        }));
        return result;
      } catch (error) {
        if (!(error instanceof Error) || error.name !== "ConditionalCheckFailedException") throw error;
      }
    }
    throw new Error("Could not save due to concurrent updates. Please try again.");
  }
  // Serialize read-modify-write updates across settings, players, and progress.
  const previous = writeQueue;
  let release = () => {};
  writeQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    const db = await getDb();
    const data = await readBoard();
    const result = mutate(data);
    db.data = data;
    await db.write();
    return result;
  } finally {
    release();
  }
}

export async function writeBoard(
  data: Omit<BoardData, "players" | "gameProgress">,
): Promise<BoardData> {
  return mutateBoard((current) => Object.assign(current, data, {
    players: current.players,
    gameProgress: current.gameProgress,
  }));
}

export async function writePlayers(players: Player[]): Promise<Player[]> {
  return mutateBoard((data) => {
    data.players = players;
    return players;
  });
}

export async function updateGameProgress(action: GameAction): Promise<GameProgress | null> {
  return mutateBoard((data) => {
    if (action.type === "reset") {
      data.gameProgress = emptyGameProgress();
      return data.gameProgress;
    }
    if (!data.questions.some((question) => question.id === action.questionId)) return null;

    const progress = data.gameProgress;
    if (!progress.viewedQuestionIds.includes(action.questionId)) {
      progress.viewedQuestionIds.push(action.questionId);
    }
    if (action.type === "complete" && !progress.completedQuestionIds.includes(action.questionId)) {
      progress.completedQuestionIds.push(action.questionId);
      const currentIndex = data.players.findIndex((player) => player.id === progress.activePlayerId);
      const index = currentIndex < 0 ? 0 : currentIndex;
      progress.activePlayerId = data.players.length > 0
        ? data.players[(index + 1) % data.players.length].id
        : null;
    }
    return progress;
  });
}
