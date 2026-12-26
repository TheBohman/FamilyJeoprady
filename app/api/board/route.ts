import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { readBoard, writeBoard } from "@/lib/db";
import type { BoardData, Category, Question } from "@/lib/types";

export async function GET() {
  return NextResponse.json(await readBoard());
}

function isRound(v: unknown): v is 1 | 2 | 3 {
  return v === 1 || v === 2 || v === 3;
}

function isCategory(v: unknown): v is Category {
  if (!v || typeof v !== "object") return false;
  const c = v as Record<string, unknown>;
  return (
    typeof c.id === "string" &&
    typeof c.col === "number" &&
    isRound(c.for_round) &&
    typeof c.t === "string"
  );
}

function isQuestion(v: unknown): v is Question {
  if (!v || typeof v !== "object") return false;
  const q = v as Record<string, unknown>;
  return (
    typeof q.id === "string" &&
    typeof q.col === "number" &&
    typeof q.row === "number" &&
    isRound(q.for_round) &&
    typeof q.q === "string" &&
    typeof q.a === "string"
  );
}

function isRowColors(v: unknown): v is BoardData["rowColors"] {
  if (!v || typeof v !== "object") return false;
  const colors = v as Record<string, unknown>;
  return (
    typeof colors.header === "string" &&
    /^#[0-9a-f]{6}$/i.test(colors.header) &&
    typeof colors.odd === "string" &&
    /^#[0-9a-f]{6}$/i.test(colors.odd) &&
    typeof colors.even === "string" &&
    /^#[0-9a-f]{6}$/i.test(colors.even)
  );
}

function validate(body: unknown): Omit<BoardData, "players" | "gameProgress"> | null {
  if (!body || typeof body !== "object") return null;
  const { title, rowColors, textColors, roundMode, headers, questions } = body as Record<string, unknown>;
  if (typeof title !== "string" || !title.trim()) return null;
  if (!isRowColors(rowColors)) return null;
  if (!isRowColors(textColors)) return null;
  if (roundMode !== "single" && roundMode !== "multiple") return null;
  if (!Array.isArray(headers) || !Array.isArray(questions)) return null;
  if (!headers.every(isCategory) || !questions.every(isQuestion)) return null;
  return { title: title.trim(), rowColors, textColors, roundMode, headers, questions };
}

export async function PUT(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const data = validate(body);
  if (!data) {
    return NextResponse.json({ error: "Invalid board data" }, { status: 400 });
  }
  const saved = await writeBoard(data);
  revalidateTag("site-title", { expire: 0 });
  return NextResponse.json(saved);
}
