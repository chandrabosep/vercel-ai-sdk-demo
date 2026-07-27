"use client";

/**
 * LESSON 01 demo — talks to app/api/generate/route.ts
 *
 * Notice: this file imports NOTHING from `ai`. The AI SDK core runs on the
 * server. From the browser it's an ordinary `fetch`. That separation is the
 * whole security model — your API key never ships to the client.
 */

import { useState } from "react";

const PRESETS = [
  "Explain what the Vercel AI SDK is to a React developer, in 3 bullet points.",
  "Give me 5 tricky interview questions about streaming responses.",
  "Rewrite this as a polite Slack message: 'the build is broken again, fix it'",
];

export default function GenerateTextDemo() {
  const [prompt, setPrompt] = useState(PRESETS[0]);
  const [instructions, setInstructions] = useState(
    "You are a precise, no-fluff technical writer.",
  );
  const [out, setOut] = useState("");
  const [meta, setMeta] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setErr(null);
    setOut("");
    setMeta(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, instructions }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Request failed");
      setOut(data.text);
      setMeta({ usage: data.usage, finishReason: data.finishReason });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-xs font-semibold text-inksoft">
          instructions (the system prompt)
        </span>
        <input
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-inksoft">prompt</span>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          className="mt-1 w-full resize-y rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </label>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p, i) => (
          <button
            key={i}
            onClick={() => setPrompt(p)}
            className="rounded-full border border-line px-2.5 py-1 text-[11px] text-inksoft transition hover:border-accent hover:text-accent"
          >
            preset {i + 1}
          </button>
        ))}
      </div>

      <button
        onClick={run}
        disabled={loading || !prompt.trim()}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-40"
      >
        {loading ? "Generating…" : "Run generateText()"}
      </button>

      {err && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">
          {err}
        </div>
      )}

      {loading && (
        <div className="rounded-lg border border-line bg-[#faf9f6] px-3 py-6 text-center text-[13px] text-inksoft">
          Waiting for the <strong>whole</strong> answer…
          <div className="mt-1 text-[11px]">
            (this is the downside of generateText — lesson 02 fixes it)
          </div>
        </div>
      )}

      {out && (
        <div className="rounded-lg border border-line bg-white p-4">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-inksoft">
            result.text
          </div>
          <p className="whitespace-pre-wrap text-[14px] leading-relaxed">{out}</p>
        </div>
      )}

      {meta && (
        <details className="rounded-lg border border-line bg-white px-3 py-2">
          <summary className="cursor-pointer text-[12px] font-semibold text-inksoft">
            What else came back? (usage, finishReason)
          </summary>
          <pre className="mt-2 overflow-x-auto rounded bg-[#1e1e2e] p-3 font-mono text-[11px] text-[#cdd6f4]">
            {JSON.stringify(meta, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}
