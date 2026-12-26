import path from "node:path";
import { JSONFilePreset } from "lowdb/node";
import type { Low } from "lowdb";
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

function getDb(): Promise<Low<BoardData>> {
  if (!dbPromise) {
    dbPromise = JSONFilePreset<BoardData>(DB_PATH, seedData);
  }
  return dbPromise;
}

export async function readBoard(): Promise<BoardData> {
  const db = await getDb();
  await db.read();
  return {
    ...db.data,
    title: db.data.title ?? DEFAULT_PAGE_TITLE,
    players: db.data.players ?? [],
    gameProgress: db.data.gameProgress ?? emptyGameProgress(),
    rowColors: { ...DEFAULT_ROW_COLORS, ...db.data.rowColors },
    textColors: { ...DEFAULT_TEXT_COLORS, ...db.data.textColors },
    roundMode: db.data.roundMode ?? "single",
  };
}

async function mutateBoard<T>(mutate: (data: BoardData) => T): Promise<T> {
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
