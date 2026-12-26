"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  categoryTitle,
  DEFAULT_ROW_COLORS,
  DEFAULT_TEXT_COLORS,
  ROUND_LABELS,
  tileValue,
  type BoardData,
  type Category,
  type Question,
  type Round,
} from "@/lib/types";

const ROUNDS: Round[] = [1, 2, 3];
const DEFAULT_ROWS = 5;

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

function newId(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}

export default function AdminEditor({ initialData }: { initialData: BoardData }) {
  const router = useRouter();
  const [data, setData] = useState<BoardData>(initialData);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [dirty, setDirty] = useState(false);

  function update(fn: (d: BoardData) => BoardData) {
    setData((d) => fn(d));
    setDirty(true);
    setStatus({ kind: "idle" });
  }

  function updateCategory(id: string, t: string) {
    update((d) => ({
      ...d,
      headers: d.headers.map((h) => (h.id === id ? { ...h, t } : h)),
    }));
  }

  function updateQuestion(id: string, patch: Partial<Pick<Question, "q" | "a">>) {
    update((d) => ({
      ...d,
      questions: d.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    }));
  }

  function addCategory(round: Round) {
    update((d) => {
      const col = d.headers.reduce((m, h) => Math.max(m, h.col), 0) + 1;
      const header: Category = { id: newId("h"), col, for_round: round, t: "New Category" };
      const rows = round === 3 ? 1 : DEFAULT_ROWS;
      const questions: Question[] = Array.from({ length: rows }, (_, i) => ({
        id: newId("q"),
        col,
        row: i + 1,
        for_round: round,
        q: "",
        a: "",
      }));
      return { ...d, headers: [...d.headers, header], questions: [...d.questions, ...questions] };
    });
  }

  function removeCategory(id: string) {
    update((d) => {
      const header = d.headers.find((h) => h.id === id);
      if (!header) return d;
      return {
        ...d,
        headers: d.headers.filter((h) => h.id !== id),
        questions: d.questions.filter(
          (q) => !(q.col === header.col && q.for_round === header.for_round),
        ),
      };
    });
  }

  function addQuestion(header: Category) {
    update((d) => {
      const row =
        d.questions
          .filter((q) => q.col === header.col && q.for_round === header.for_round)
          .reduce((m, q) => Math.max(m, q.row), 0) + 1;
      return {
        ...d,
        questions: [
          ...d.questions,
          { id: newId("q"), col: header.col, row, for_round: header.for_round, q: "", a: "" },
        ],
      };
    });
  }

  function removeQuestion(id: string) {
    update((d) => {
      const target = d.questions.find((q) => q.id === id);
      if (!target) return d;
      // Renumber remaining rows in the column so dollar values stay sequential
      let row = 0;
      const questions = d.questions
        .filter((q) => q.id !== id)
        .sort((a, b) => a.row - b.row)
        .map((q) =>
          q.col === target.col && q.for_round === target.for_round
            ? { ...q, row: ++row }
            : q,
        );
      return { ...d, questions };
    });
  }

  async function save() {
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/board", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Save failed (${res.status})`);
      }
      setData(await res.json());
      setDirty(false);
      setStatus({ kind: "saved" });
      router.refresh();
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Save failed" });
    }
  }

  async function reload() {
    setStatus({ kind: "idle" });
    const res = await fetch("/api/board", { cache: "no-store" });
    setData(await res.json());
    setDirty(false);
  }

  return (
    <>
      <div className="admin_toolbar">
        <button onClick={save} disabled={status.kind === "saving" || !dirty || !data.title.trim()}>
          {status.kind === "saving" ? "Saving…" : "Save changes"}
        </button>
        <button className="secondary" onClick={reload} disabled={status.kind === "saving"}>
          Discard &amp; reload
        </button>
        <span className={`admin_status ${status.kind === "error" ? "error" : ""}`}>
          {status.kind === "saved" && "Saved to data/db.json"}
          {status.kind === "error" && status.message}
          {status.kind === "idle" && dirty && "Unsaved changes"}
        </span>
      </div>

      <label>
        Page title
        <input
          value={data.title}
          onChange={(e) => update((d) => ({ ...d, title: e.target.value }))}
          placeholder="Page title"
          required
        />
      </label>

      <div className="admin_toolbar">
        <label>
          Header row color
          <input
            type="color"
            value={data.rowColors.header}
            onChange={(e) => update((d) => ({
              ...d,
              rowColors: { ...d.rowColors, header: e.target.value },
            }))}
          />
        </label>
        <label>
          Odd row color
          <input
            type="color"
            value={data.rowColors.odd}
            onChange={(e) => update((d) => ({
              ...d,
              rowColors: { ...d.rowColors, odd: e.target.value },
            }))}
          />
        </label>
        <label>
          Even row color
          <input
            type="color"
            value={data.rowColors.even}
            onChange={(e) => update((d) => ({
              ...d,
              rowColors: { ...d.rowColors, even: e.target.value },
            }))}
          />
        </label>
        <button
          type="button"
          className="secondary"
          onClick={() => update((d) => ({
            ...d,
            rowColors: { ...DEFAULT_ROW_COLORS },
            textColors: { ...DEFAULT_TEXT_COLORS },
          }))}
        >
          Reset colors to defaults
        </button>
        <label>
          Game rounds
          <select
            value={data.roundMode}
            onChange={(e) => {
              const roundMode = e.target.value;
              if (roundMode === "single" || roundMode === "multiple") {
                update((d) => ({ ...d, roundMode }));
              }
            }}
          >
            <option value="single">Single round</option>
            <option value="multiple">Multiple rounds</option>
          </select>
        </label>
      </div>

      <div className="admin_toolbar">
        <label>
          Header text color
          <input
            type="color"
            value={data.textColors.header}
            onChange={(e) => update((d) => ({
              ...d,
              textColors: { ...d.textColors, header: e.target.value },
            }))}
          />
        </label>
        <label>
          Odd row text color
          <input
            type="color"
            value={data.textColors.odd}
            onChange={(e) => update((d) => ({
              ...d,
              textColors: { ...d.textColors, odd: e.target.value },
            }))}
          />
        </label>
        <label>
          Even row text color
          <input
            type="color"
            value={data.textColors.even}
            onChange={(e) => update((d) => ({
              ...d,
              textColors: { ...d.textColors, even: e.target.value },
            }))}
          />
        </label>
      </div>

      {ROUNDS.map((round) => {
        const headers = data.headers
          .filter((h) => h.for_round === round)
          .sort((a, b) => a.col - b.col);
        return (
          <section className="admin_round" key={round}>
            <div className="admin_toolbar">
              <h2>{ROUND_LABELS[round]} {data.title}</h2>
              <button className="secondary" onClick={() => addCategory(round)}>
                + Add category
              </button>
            </div>
            {headers.map((h) => {
              const questions = data.questions
                .filter((q) => q.col === h.col && q.for_round === round)
                .sort((a, b) => a.row - b.row);
              return (
                <div className="admin_category" key={h.id}>
                  <div className="admin_category_head">
                    <input
                      value={categoryTitle(h, data.title)}
                      onChange={(e) => updateCategory(h.id, e.target.value)}
                      placeholder="Category title"
                      aria-label="Category title"
                      title="Use {siteTitle} to include the current site title"
                    />
                    <button className="danger" onClick={() => removeCategory(h.id)}>
                      Remove category
                    </button>
                  </div>
                  {questions.map((q) => (
                    <div className="admin_question" key={q.id}>
                      <div className="value">{tileValue(q.row)}</div>
                      <textarea
                        value={q.q}
                        onChange={(e) => updateQuestion(q.id, { q: e.target.value })}
                        placeholder="Clue"
                        aria-label="Clue"
                      />
                      <textarea
                        value={q.a}
                        onChange={(e) => updateQuestion(q.id, { a: e.target.value })}
                        placeholder="Response"
                        aria-label="Response"
                      />
                      <button className="danger" onClick={() => removeQuestion(q.id)}>
                        ✕
                      </button>
                    </div>
                  ))}
                  <div>
                    <button className="secondary" onClick={() => addQuestion(h)}>
                      + Add clue
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
