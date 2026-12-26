import { NextResponse } from "next/server";
import { readBoard, updateGameProgress } from "@/lib/db";
import type { GameAction } from "@/lib/types";

export async function GET() {
  return NextResponse.json((await readBoard()).gameProgress);
}

function isGameAction(value: unknown): value is GameAction {
  if (!value || typeof value !== "object") return false;
  const action = value as Record<string, unknown>;
  return action.type === "reset" || (
    (action.type === "view" || action.type === "complete") &&
    typeof action.questionId === "string" &&
    action.questionId.length > 0
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!isGameAction(body)) {
    return NextResponse.json({ error: "Invalid game action" }, { status: 400 });
  }
  const progress = await updateGameProgress(body);
  if (!progress) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }
  return NextResponse.json(progress);
}
