"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { savePlayers } from "@/lib/players-client";
import type { Player } from "@/lib/types";

export default function PlayersEditor({ initialPlayers }: { initialPlayers: Player[] }) {
  const router = useRouter();
  const [players, setPlayers] = useState(initialPlayers);
  const [name, setName] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);

  function update(next: Player[]) {
    setPlayers(next);
    setDirty(true);
    setMessage("");
    setError("");
  }

  function addPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Enter a player name.");
      return;
    }
    const id = Array.from(
      crypto.getRandomValues(new Uint8Array(16)),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
    update([...players, { id, name: name.trim() }]);
    setName("");
  }

  function movePlayer(from: number, to: number) {
    if (saving || from === to || from < 0 || to < 0 || to >= players.length) return;
    const next = [...players];
    const [player] = next.splice(from, 1);
    next.splice(to, 0, player);
    update(next);
  }

  async function save() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      setPlayers(await savePlayers(players));
      setDirty(false);
      setMessage("Players saved.");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save players.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form className="admin_toolbar" onSubmit={addPlayer}>
        <label>
          Player name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={saving}
            required
          />
        </label>
        <button type="submit" disabled={saving}>Add player</button>
      </form>
      <p>Drag players or use Up/Down to reorder turns, then press Save players.</p>
      <ol className="admin_players" aria-label="Player turn order">
        {players.map((player, index) => (
          <li
            key={player.id}
            draggable={!saving}
            className={draggingId === player.id ? "dragging" : ""}
            onDragStart={(event) => {
              setDraggingId(player.id);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", player.id);
            }}
            onDragEnd={() => setDraggingId(null)}
            onDragOver={(event) => {
              if (draggingId && !saving) event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (draggingId) {
                movePlayer(players.findIndex((entry) => entry.id === draggingId), index);
              }
              setDraggingId(null);
            }}
          >
            <span className="player_drag_handle" aria-hidden="true" title="Drag to reorder">
              ::
            </span>
            <label>
              Player {index + 1} name
              <input
                value={player.name}
                onChange={(event) => update(players.map((entry) =>
                  entry.id === player.id ? { ...entry, name: event.target.value } : entry,
                ))}
                disabled={saving}
              />
            </label>
            <span className="player_order_controls">
              <button
                type="button"
                className="secondary"
                aria-label={`Move ${player.name} up`}
                disabled={saving || index === 0}
                onClick={() => movePlayer(index, index - 1)}
              >
                Up
              </button>
              <button
                type="button"
                className="secondary"
                aria-label={`Move ${player.name} down`}
                disabled={saving || index === players.length - 1}
                onClick={() => movePlayer(index, index + 1)}
              >
                Down
              </button>
            </span>
            <button
              type="button"
              className="danger"
              onClick={() => update(players.filter((entry) => entry.id !== player.id))}
              disabled={saving}
              aria-label={`Remove ${player.name}`}
            >
              Remove
            </button>
          </li>
        ))}
      </ol>
      {players.length === 0 && <p>No players yet. Add players to show them on the board.</p>}
      <div className="admin_toolbar">
        <button
          type="button"
          onClick={save}
          disabled={saving || !dirty || players.some((player) => !player.name.trim())}
        >
          {saving ? "Saving..." : "Save players"}
        </button>
        <span role="status">{message || (dirty ? "Unsaved changes" : "")}</span>
      </div>
      {error && <p role="alert" className="admin_status error">{error}</p>}
    </>
  );
}
