import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { test } from "node:test";

async function run(command, args, env) {
  const child = spawn(command, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  const [code] = await once(child, "close");
  return { code, output };
}

test("migrates once and preserves concurrent DynamoDB updates", { timeout: 60000 }, async (t) => {
  let item;
  let heldReads = [];
  let holdReads = false;
  let conflicts = 0;
  const mock = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const input = JSON.parse(body);
    const operation = req.headers["x-amz-target"].split(".").at(-1);
    res.setHeader("content-type", "application/x-amz-json-1.0");
    if (operation === "GetItem") {
      const result = JSON.stringify(item ? { Item: item } : {});
      if (holdReads) {
        heldReads.push(() => res.end(result));
        if (heldReads.length === 2) {
          holdReads = false;
          heldReads.forEach((respond) => respond());
          heldReads = [];
        }
      } else {
        res.end(result);
      }
    } else if (operation === "PutItem") {
      const expected = input.ExpressionAttributeValues?.[":version"]?.N;
      if ((input.ConditionExpression === "attribute_not_exists(id)" && item) ||
          (expected !== undefined && item?.version?.N !== expected)) {
        if (expected !== undefined) conflicts++;
        res.writeHead(400, { "x-amzn-errortype": "ConditionalCheckFailedException" });
        res.end(JSON.stringify({ __type: "ConditionalCheckFailedException", message: "conflict" }));
      } else {
        item = input.Item;
        res.end("{}");
      }
    } else {
      res.writeHead(400);
      res.end(JSON.stringify({ message: `Unexpected operation: ${operation}` }));
    }
  });
  mock.listen(0, "127.0.0.1");
  await once(mock, "listening");
  t.after(() => mock.close());

  const portServer = createServer();
  portServer.listen(0, "127.0.0.1");
  await once(portServer, "listening");
  const port = portServer.address().port;
  await new Promise((resolve) => portServer.close(resolve));

  const env = {
    ...process.env,
    DYNAMODB_TABLE: "TestTable",
    DYNAMODB_REGION: "us-east-1",
    AWS_ACCESS_KEY_ID: "test",
    AWS_SECRET_ACCESS_KEY: "test",
    AWS_SESSION_TOKEN: "",
    AWS_PROFILE: "",
    AWS_ENDPOINT_URL_DYNAMODB: `http://127.0.0.1:${mock.address().port}`,
    AWS_EC2_METADATA_DISABLED: "true",
  };
  const migration = ["scripts/migrate-dynamodb.mjs"];
  const first = await run(process.execPath, migration, env);
  assert.equal(first.code, 0, first.output);
  const original = JSON.parse(await readFile("data/db.json", "utf8"));
  const migratedItem = structuredClone(item);
  const second = await run(process.execPath, migration, env);
  assert.notEqual(second.code, 0);
  assert.match(second.output, /without overwriting/);
  assert.deepEqual(item, migratedItem);

  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    env, stdio: ["ignore", "pipe", "pipe"],
  });
  t.after(() => next.kill());
  let output = "";
  next.stdout.on("data", (chunk) => { output += chunk; });
  next.stderr.on("data", (chunk) => { output += chunk; });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const response = await fetch(`${base}/api/game`);
      if (response.ok) { ready = true; break; }
    } catch {
      // The server may not be listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.ok(ready, output);

  const initialBoard = await (await fetch(`${base}/api/board`)).json();
  assert.deepEqual(initialBoard, original);
  const reset = await fetch(`${base}/api/game`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "reset" }),
  });
  assert.equal(reset.status, 200);

  const questionId = original.questions[0].id;
  const players = [{ id: "integration-player", name: "Test player" }];
  holdReads = true;
  const [game, roster] = await Promise.all([
    fetch(`${base}/api/game`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "view", questionId }),
    }),
    fetch(`${base}/api/players`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(players),
    }),
  ]);
  assert.equal(game.status, 200);
  assert.equal(roster.status, 200);
  assert.ok(conflicts > 0);
  const board = await (await fetch(`${base}/api/board`)).json();
  assert.ok(board.gameProgress.viewedQuestionIds.includes(questionId));
  assert.deepEqual(board.players, players);
});
