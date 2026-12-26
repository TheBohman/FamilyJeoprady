import type { Metadata } from "next";
import { Bebas_Neue } from "next/font/google";
import { connection } from "next/server";
import { Suspense } from "react";
import { readBoard } from "@/lib/db";
import "./globals.css";

const bebas = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
});

export async function generateMetadata(): Promise<Metadata> {
  const data = await readBoard();
  return {
    title: data.title,
    description: "A Jeopardy-style trivia board",
  };
}

async function DynamicMarker() {
  await connection();
  return null;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={bebas.variable}>
      <body>
        <Suspense fallback={null}><DynamicMarker /></Suspense>
        {children}
      </body>
    </html>
  );
}