import type { Player } from "./types";

export async function savePlayers(players: Player[]): Promise<Player[]> {
  const response = await fetch("/api/players", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(players),
  });
  if (!response.ok) {
    const body: { error: string } = await response.json();
    throw new Error(body.error);
  }
  return response.json();
}
