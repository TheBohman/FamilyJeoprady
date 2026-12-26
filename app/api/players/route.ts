import { NextResponse } from "next/server";
import { readBoard, writePlayers } from "@/lib/db";
import type { Player } from "@/lib/types";

export async function GET() {
  return NextResponse.json((await readBoard()).players);
}

function isPlayer(value: unknown): value is Player {
  if (!value || typeof value !== "object") return false;
  const player = value as Record<string, unknown>;
  return (
    typeof player.id === "string" &&
    player.id.trim().length > 0 &&
    typeof player.name === "string" &&
    player.name.trim().length > 0
  );
}

export async function PUT(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (
    !Array.isArray(body) ||
    !body.every(isPlayer) ||
    new Set(body.map((player) => player.id)).size !== body.length
  ) {
    return NextResponse.json({ error: "Invalid player list" }, { status: 400 });
  }
  const players = body.map(({ id, name }) => ({ id, name: name.trim() }));
  return NextResponse.json(await writePlayers(players));
}
