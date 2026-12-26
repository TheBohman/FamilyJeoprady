import Link from "next/link";
import { Suspense } from "react";
import PlayersEditor from "@/components/PlayersEditor";
import { readBoard } from "@/lib/db";

async function LivePlayers() {
  const data = await readBoard();
  return (
    <>
      <div className="admin_toolbar">
        <h1>{data.title} Players</h1>
        <Link href="/admin">Back to admin</Link>
        <Link href="/">Back to board</Link>
      </div>
      <PlayersEditor initialPlayers={data.players} />
    </>
  );
}

export default function PlayersPage() {
  return (
    <main className="admin">
      <Suspense fallback={<div className="admin_status">Loading players...</div>}>
        <LivePlayers />
      </Suspense>
    </main>
  );
}
