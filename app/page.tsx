import Link from "next/link";
import { Suspense } from "react";
import Board from "@/components/Board";
import { readBoard } from "@/lib/db";

async function LiveBoard() {
  const data = await readBoard();
  return <Board data={data} />;
}

export default function Home() {
  return (
    <main>
      <Suspense fallback={<div className="jd_container loading">Loading…</div>}>
        <LiveBoard />
      </Suspense>
      <Link href="/admin" className="admin_link">
        Admin
      </Link>
    </main>
  );
}