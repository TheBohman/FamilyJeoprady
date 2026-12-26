"use client";

import { Fragment, useState, type CSSProperties } from "react";
import Block from "./Block";
import FitText from "./FitText";
import PlayersList from "./PlayersList";
import {
  categoryTitle,
  ROUND_LABELS,
  type BoardData,
  type GameAction,
  type GameProgress,
  type Round,
} from "@/lib/types";

const ROUNDS: Round[] = [1, 2, 3];

export default function Board({ data }: { data: BoardData }) {
  const [selectedRound, setSelectedRound] = useState<Round>(1);
  const players = data.players;
  const [progress, setProgress] = useState(data.gameProgress);
  const [savingProgress, setSavingProgress] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [gameVersion, setGameVersion] = useState(0);
  const [gameError, setGameError] = useState("");
  const [gameMessage, setGameMessage] = useState("");
  const currentPlayerId = players.some((player) => player.id === progress.activePlayerId)
    ? progress.activePlayerId
    : players[0]?.id ?? null;

  async function changeGame(action: GameAction) {
    setSavingProgress(true);
    setGameMessage("");
    try {
      const response = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
          ? body.error
          : `Could not save game progress (${response.status}).`;
        throw new Error(message);
      }
      const saved: GameProgress = await response.json();
      setProgress(saved);
    } finally {
      setSavingProgress(false);
    }
  }

  async function startNewGame() {
    setResetting(true);
    setGameError("");
    try {
      await changeGame({ type: "reset" });
      setSelectedRound(1);
      setGameVersion((version) => version + 1);
      setGameMessage("New game started.");
    } catch (error) {
      setGameError(error instanceof Error ? error.message : "Could not start a new game.");
    } finally {
      setResetting(false);
    }
  }

  const round = data.roundMode === "multiple" ? selectedRound : 1;
  const colors: CSSProperties & Record<
    `--row-${"header" | "odd" | "even"}-${"color" | "text-color"}`,
    string
  > = {
    "--row-header-color": data.rowColors.header,
    "--row-odd-color": data.rowColors.odd,
    "--row-even-color": data.rowColors.even,
    "--row-header-text-color": data.textColors.header,
    "--row-odd-text-color": data.textColors.odd,
    "--row-even-text-color": data.textColors.even,
  };

  const headers = data.headers
    .filter((h) => h.for_round === round)
    .sort((a, b) => a.col - b.col);
  const questions = data.questions.filter((q) => q.for_round === round);

  // Lay the board out as one grid so headers (row 1) and each clue row share
  // a height across columns. Boards with fewer than three categories stay
  // centered at one-third width like the original three-column layout.
  const gridCols = Math.max(3, headers.length);
  const colOffset = Math.floor((gridCols - headers.length) / 2);

  const gameControls = (
    <div className="game_controls">
      <div className="game_toolbar">
        <button
          type="button"
          className="question_action"
          disabled={resetting || savingProgress}
          onClick={startNewGame}
        >
          {resetting ? "Starting..." : "Start a new game"}
        </button>
        <span role="status">{gameMessage}</span>
      </div>
      {gameError && <p className="game_error" role="alert">{gameError}</p>}
    </div>
  );

  return (
    <div className={`game_layout${players.length > 0 ? " has_players" : ""}`}>
      {players.length > 0 && (
        <div className="game_sidebar">
          <PlayersList
            players={players}
            activePlayerId={currentPlayerId}
          />
          {gameControls}
        </div>
      )}
      <div className="jd_container" style={colors}>
        {players.length === 0 && gameControls}
        {data.roundMode === "multiple" && (
          <nav className="round_selector" aria-label="Game rounds">
            {ROUNDS.map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={round === option}
                onClick={() => setSelectedRound(option)}
              >
                {ROUND_LABELS[option]} {data.title}
              </button>
            ))}
          </nav>
        )}
        <div
          className="cols"
          style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
        >
          {headers.map((h, i) => {
            const gridColumn = colOffset + i + 1;
            return (
              <Fragment key={h.id}>
                <div className="header jd_cell" style={{ gridColumn, gridRow: 1 }}>
                  <div className="block">
                    <FitText className="front" text={categoryTitle(h, data.title)} />
                  </div>
                </div>
                {questions
                  .filter((q) => q.col === h.col)
                  .sort((a, b) => a.row - b.row)
                  .map((q) => (
                    <div
                      className="jd_cell"
                      key={`${gameVersion}-${round}-${q.id}`}
                      style={{ gridColumn, gridRow: q.row + 1 }}
                    >
                      <Block
                        question={q}
                        category={categoryTitle(h, data.title)}
                        done={progress.viewedQuestionIds.includes(q.id)}
                        disabled={savingProgress || resetting}
                        onView={() => changeGame({ type: "view", questionId: q.id })}
                        onComplete={() => changeGame({ type: "complete", questionId: q.id })}
                      />
                    </div>
                  ))}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
