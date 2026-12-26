export type Round = 1 | 2 | 3;

export interface Category {
  id: string;
  col: number;
  for_round: Round;
  t: string;
}

export interface Question {
  id: string;
  col: number;
  row: number;
  for_round: Round;
  q: string;
  a: string;
}

export interface RowColors {
  header: string;
  odd: string;
  even: string;
}

export interface Player {
  id: string;
  name: string;
}

export interface GameProgress {
  viewedQuestionIds: string[];
  completedQuestionIds: string[];
  activePlayerId: string | null;
}

export type GameAction =
  | { type: "view" | "complete"; questionId: string }
  | { type: "reset" };

export function emptyGameProgress(): GameProgress {
  return { viewedQuestionIds: [], completedQuestionIds: [], activePlayerId: null };
}

export interface BoardData {
  title: string;
  players: Player[];
  gameProgress: GameProgress;
  rowColors: RowColors;
  textColors: RowColors;
  roundMode: "single" | "multiple";
  headers: Category[];
  questions: Question[];
}

export const DEFAULT_PAGE_TITLE = "Jeopradale!";

export const DEFAULT_ROW_COLORS = {
  header: "#c28900",
  odd: "#027d1c",
  even: "#7d0202",
};

export const DEFAULT_TEXT_COLORS = {
  header: "#ffffff",
  odd: "#ffffff",
  even: "#ffffff",
};

export const VALUE_STEP = 100;

export function categoryTitle(category: Category, siteTitle: string): string {
  return category.t.replaceAll("{siteTitle}", () => siteTitle);
}

export function tileValue(row: number): number {
  return row * VALUE_STEP;
}

export const ROUND_LABELS: Record<Round, string> = {
  1: "Single",
  2: "Double",
  3: "Final",
};
