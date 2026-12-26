"use client";

import { useEffect, useRef, useState } from "react";
import { tileValue, type Question } from "@/lib/types";

interface BlockProps {
  question: Question;
  category: string;
  done: boolean;
  disabled: boolean;
  onView: () => Promise<void>;
  onComplete: () => Promise<void>;
}

const COUNTDOWN_MS = 30_000;

function QuestionTimer() {
  const [remaining, setRemaining] = useState(COUNTDOWN_MS);
  const [running, setRunning] = useState(false);
  const deadline = useRef(0);

  useEffect(() => {
    if (!running) return;

    const interval = setInterval(() => {
      const timeLeft = Math.max(0, deadline.current - performance.now());
      setRemaining(timeLeft);
      if (timeLeft === 0) setRunning(false);
    }, 100);

    return () => clearInterval(interval);
  }, [running]);

  return (
    <div className="question_timer">
      <button
        type="button"
        disabled={remaining === 0}
        onClick={() => {
          if (running) {
            setRemaining(Math.max(0, deadline.current - performance.now()));
            setRunning(false);
          } else {
            deadline.current = performance.now() + remaining;
            setRunning(true);
          }
        }}
      >
        {running ? "Pause" : remaining < COUNTDOWN_MS ? "Resume" : "Start"}
      </button>
      <span role="timer" aria-label="Time remaining">
        0:{Math.ceil(remaining / 1000).toString().padStart(2, "0")}
      </span>
    </div>
  );
}

/**
 * A single clue tile with explicit answer reveal and one-time completion.
 */
export default function Block({ question, category, done, disabled, onView, onComplete }: BlockProps) {
  const [asking, setAsking] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);

  const value = tileValue(question.row);

  async function open() {
    if (done || disabled || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      await onView();
      setAsking(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save viewed question.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function complete() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      await onComplete();
      setAsking(false);
      setAnswering(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save question completion.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className={`block ${question.row % 2 === 1 ? "row_odd" : "row_even"}`}>
      <button
        type="button"
        className="content tile_button"
        disabled={done || disabled || saving}
        onClick={open}
      >
        {done ? "" : value}
      </button>
      {error && !asking && <p className="game_error" role="alert">{error}</p>}
      {asking && !answering && (
        <div className="face back question_face">
          <div className="content">{question.q}</div>
          <div className="question_actions">
            <QuestionTimer />
            <button
              type="button"
              className="question_action"
              onClick={() => setAnswering(true)}
            >
              Show answer
            </button>
          </div>
        </div>
      )}
      {answering && (
        <div className="face back" onClick={complete}>
          <div className="content">{question.a}</div>
          {error && <p className="game_error" role="alert" onClick={(event) => event.stopPropagation()}>{error}</p>}
          <div className="question_actions">
            <div className="answer_context" aria-label="Question category and value">
              <span>{category}</span>
              <span>{value}</span>
            </div>
            <button type="button" className="question_action" disabled={saving}>
              {saving ? "Saving..." : "Done"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
