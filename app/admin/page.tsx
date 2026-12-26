import Link from "next/link";
import { Suspense } from "react";
import AdminEditor from "@/components/AdminEditor";
import { readBoard } from "@/lib/db";

async function LiveEditor() {
  const data = await readBoard();
  return (
    <>
      <div className="admin_toolbar">
        <h1>{data.title} Admin</h1>
        <Link href="/">&larr; Back to board</Link>
        <Link href="/admin/players">Manage players</Link>
      </div>
      <AdminEditor initialData={data} />
    </>
  );
}

export default function AdminPage() {
  return (
    <main className="admin">
      <Suspense fallback={<div className="admin_status">Loading…</div>}>
        <LiveEditor />
      </Suspense>
    </main>
  );
}