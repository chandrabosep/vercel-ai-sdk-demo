import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { hasApiKey } from "@/lib/ai";

// NOTE: deliberately using system fonts (no next/font/google) so this app
// builds and runs with zero network access. One less thing to fail at 8am.

export const metadata: Metadata = {
  title: "Vercel AI SDK — Crash Course",
  description:
    "A hands-on, annotated tour of the Vercel AI SDK: text, streaming chat, speech-to-text, text-to-speech, structured output and tools.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // This is a Server Component, so it can safely read process.env.
  // The boolean (not the key!) is what gets passed to the client sidebar.
  const keyPresent = hasApiKey();

  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-dvh">
        <Sidebar keyPresent={keyPresent} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-5xl px-5 py-8 lg:px-10 lg:py-10">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
