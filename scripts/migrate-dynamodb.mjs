import { readFile } from "node:fs/promises";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const table = process.env.DYNAMODB_TABLE;
const region = process.env.DYNAMODB_REGION;
if (!table || !region) {
  throw new Error("Set DYNAMODB_TABLE and DYNAMODB_REGION before running the migration.");
}

const data = JSON.parse(await readFile("data/db.json", "utf8"));
if (!data || !Array.isArray(data.headers) || !Array.isArray(data.questions)) {
  throw new Error("data/db.json does not contain a valid board.");
}

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
try {
  await dynamo.send(new PutCommand({
    TableName: table,
    Item: { id: "board", version: 1, data },
    ConditionExpression: "attribute_not_exists(id)",
  }));
} catch (error) {
  if (error instanceof Error && error.name === "ConditionalCheckFailedException") {
    throw new Error("The DynamoDB board already exists. Migration stopped without overwriting it.");
  }
  throw error;
}
console.log(`Migrated data/db.json to ${table} in ${region}.`);
