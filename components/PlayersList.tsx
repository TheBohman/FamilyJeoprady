"use client";

import Link from "next/link";
import type { Player } from "@/lib/types";

interface PlayersListProps {
  players: Player[];
  activePlayerId: string | null;
}

export default function PlayersList({ players, activePlayerId }: PlayersListProps) {
  return (
    <aside className="players_panel" aria-label="Players">
      <h2>Players</h2>
      <ol aria-label="Player turn order">
        {players.map((player) => (
          <li
            key={player.id}
            aria-current={player.id === activePlayerId ? "true" : undefined}
          >
            <span className="player_marker" aria-hidden="true">
              {player.id === activePlayerId ? ">" : ""}
            </span>
            <span className="player_name">{player.name}</span>
          </li>
        ))}
      </ol>
      <Link href="/admin/players">Manage players</Link>
    </aside>
  );
}
