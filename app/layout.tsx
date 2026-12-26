import type { Metadata } from "next";
import { cacheTag } from "next/cache";
import { Bebas_Neue } from "next/font/google";
import { readBoard } from "@/lib/db";
import "./globals.css";

const bebas = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
});

export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  cacheTag("site-title");
  const data = await readBoard();
  return {
    title: data.title,
    description: "A Jeopardy-style trivia board",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={bebas.variable}>
      <body>{children}</body>
    </html>
  );
}