"use client";

/**
 * LESSON 04 demo — type text, hear it spoken.
 * Server half lives in app/api/tts/route.ts
 */

import { useEffect, useRef, useState } from "react";

const VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;

const SAMPLES = [
  "Hi! I'm a text to speech demo built with the Vercel AI SDK.",
  "Your flight to Bengaluru departs at four fifteen from gate twenty two.",
  "The build passed. Forty seven tests, zero failures, eleven seconds.",
];

export default function TtsDemo() {
  const [text, setText] = useState(SAMPLES[0]);
  const [voice, setVoice] = useState<(typeof VOICES)[number]>("alloy");
  const [speed, setSpeed] = useState(1);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Free the old blob URL whenever we replace it (otherwise: memory leak).
  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  async function speak() {
    setBusy(true);
    setErr(null);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice, speed }),
      });

      if (!res.ok) {
        // The route returns JSON on failure and audio on success.
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message ?? "Speech generation failed");
      }

      // ── The key bit: the response body IS the mp3 ────────────────────────
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
      setMs(Math.round(performance.now() - t0));

      // Autoplay works here because it's inside a user-initiated click.
      requestAnimationFrame(() => audioRef.current?.play().catch(() => {}));
      // ─────────────────────────────────────────────────────────────────────
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={600}
        className="w-full resize-y rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
      />

      <div className="flex flex-wrap gap-1.5">
        {SAMPLES.map((s, i) => (
          <button
            key={i}
            onClick={() => setText(s)}
            className="rounded-full border border-line px-2.5 py-1 text-[11px] text-inksoft transition hover:border-accent hover:text-accent"
          >
            sample {i + 1}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold text-inksoft">voice</span>
          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value as (typeof VOICES)[number])}
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {VOICES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-inksoft">
            speed — {speed.toFixed(2)}×
          </span>
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.05}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="mt-3 w-full accent-indigo-700"
          />
        </label>
      </div>

      <button
        onClick={speak}
        disabled={busy || !text.trim()}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-40"
      >
        {busy ? "Generating audio…" : "🔊 Speak it"}
      </button>

      {err && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">
          {err}
        </div>
      )}

      {url && (
        <div className="rounded-lg border border-line bg-white p-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-inksoft">
              generated audio
            </span>
            {ms !== null && (
              <span className="font-mono text-[11px] text-inksoft">{ms} ms</span>
            )}
          </div>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio ref={audioRef} controls src={url} className="w-full" />
          <a
            href={url}
            download="speech.mp3"
            className="mt-2 inline-block text-[11px] text-accent underline"
          >
            download the mp3
          </a>
        </div>
      )}
    </div>
  );
}
