import type { Player } from "./types";

export async function savePlayers(players: Player[]): Promise<Player[]> {
  const response = await fetch("/api/players", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(players),
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error
      : `Could not save players (${response.status}).`;
    throw new Error(message);
  }
  return response.json();
}
