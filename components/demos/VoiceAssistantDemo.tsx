"use client";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 05 demo — hold a spoken conversation
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  Client responsibilities (this file):
 *    - record the mic
 *    - send the clip + the conversation history so far
 *    - render the transcript + reply
 *    - play the returned audio
 *
 *  Server responsibilities (app/api/voice/route.ts):
 *    - transcribe → generateText → generateSpeech
 *
 *  The `history` round-trip is the interesting part: HTTP is stateless, so the
 *  client is the one holding the conversation. The server just transforms it.
 */

import { useEffect, useRef, useState } from "react";
import { useRecorder } from "../useRecorder";

type Turn = { role: "user" | "assistant"; content: string };
type Timings = { stt: number; llm: number; tts: number; total: number };

export default function VoiceAssistantDemo() {
  const rec = useRecorder();
  const [history, setHistory] = useState<Turn[]>([]);
  const [busy, setBusy] = useState<null | "stt" | "thinking">(null);
  const [timings, setTimings] = useState<Timings | null>(null);
  const [voice, setVoice] = useState("nova");
  const [err, setErr] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [history, busy]);

  async function handleClip(blob: Blob) {
    setBusy("stt");
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("audio", blob, "turn.webm");
      fd.append("voice", voice);
      // Send the conversation so far. The server appends to it and hands it back.
      fd.append("history", JSON.stringify(history));

      setBusy("thinking");
      const res = await fetch("/api/voice", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Voice request failed");

      // The server returns the FULL updated history — just adopt it.
      setHistory(data.history);
      setTimings(data.timings);

      // ── Play the reply ───────────────────────────────────────────────────
      // The audio came back as base64 inside JSON, so turn it into a data URL.
      // (For long audio you'd stream it instead — see lesson 04's approach.)
      const src = `data:${data.audioMediaType};base64,${data.audioBase64}`;
      if (audioRef.current) {
        audioRef.current.src = src;
        await audioRef.current.play().catch(() => {});
      }
      // ─────────────────────────────────────────────────────────────────────
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function toggle() {
    if (rec.isRecording) {
      const blob = await rec.stop();
      if (blob) await handleClip(blob);
    } else {
      setErr(null);
      await rec.start();
    }
  }

  const working = busy !== null;

  return (
    <div className="space-y-4">
      {/* ── conversation ─────────────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        className="h-[300px] space-y-3 overflow-y-auto rounded-xl border border-line bg-white p-4"
      >
        {history.length === 0 && !working && (
          <div className="pt-20 text-center text-[13px] text-inksoft">
            Press the mic and ask something out loud.
            <div className="mt-1 text-[11px]">
              e.g. “What&apos;s the difference between streaming and blocking?”
            </div>
          </div>
        )}

        {history.map((t, i) => (
          <div
            key={i}
            className={t.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed ${
                t.role === "user" ? "bg-accent text-white" : "bg-[#f4f2ee]"
              }`}
            >
              <div
                className={`mb-0.5 text-[10px] uppercase tracking-wide ${
                  t.role === "user" ? "text-indigo-200" : "text-inksoft"
                }`}
              >
                {t.role === "user" ? "you said" : "assistant"}
              </div>
              {t.content}
            </div>
          </div>
        ))}

        {working && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-[#f4f2ee] px-3.5 py-2 text-[12.5px] text-inksoft">
              <span className="blink">●</span>{" "}
              {busy === "stt" ? "uploading audio…" : "transcribing → thinking → speaking…"}
            </div>
          </div>
        )}
      </div>

      {/* ── controls ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-white py-6">
        <button
          onClick={toggle}
          disabled={working || rec.state === "requesting"}
          className={`flex h-20 w-20 items-center justify-center rounded-full text-3xl transition disabled:opacity-40 ${
            rec.isRecording
              ? "recording bg-red-600 text-white"
              : "bg-accent text-white hover:bg-indigo-800"
          }`}
        >
          {rec.isRecording ? "■" : "🎙"}
        </button>
        <div className="text-[13px] font-semibold">
          {rec.isRecording
            ? `Listening — ${rec.seconds}s (click to send)`
            : working
              ? "Working…"
              : "Click to talk"}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-inksoft">voice</span>
          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            className="rounded border border-line bg-white px-2 py-1 text-[12px]"
          >
            {["alloy", "echo", "fable", "onyx", "nova", "shimmer"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          {history.length > 0 && (
            <button
              onClick={() => {
                setHistory([]);
                setTimings(null);
              }}
              className="rounded border border-line px-2 py-1 text-[11px] text-inksoft hover:border-accent hover:text-accent"
            >
              reset conversation
            </button>
          )}
        </div>
      </div>

      {rec.error && (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900 ring-1 ring-amber-200">
          Mic blocked: {rec.error}
        </div>
      )}
      {err && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">
          {err}
        </div>
      )}

      {/* ── the waterfall: WHERE the time actually goes ──────────────────── */}
      {timings && <Waterfall t={timings} />}

      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audioRef} controls className="w-full" />
    </div>
  );
}

/** Shows how the round-trip time splits across the three AI calls. */
function Waterfall({ t }: { t: Timings }) {
  const rows = [
    { label: "1. transcribe() — speech→text", ms: t.stt, color: "bg-rose-400" },
    { label: "2. generateText() — think", ms: t.llm, color: "bg-indigo-400" },
    { label: "3. generateSpeech() — text→speech", ms: t.tts, color: "bg-emerald-400" },
  ];
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-inksoft">
          where the time went
        </span>
        <span className="font-mono text-[12px]">{t.total} ms total</span>
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="mb-0.5 flex justify-between text-[11.5px]">
              <span>{r.label}</span>
              <span className="font-mono text-inksoft">{r.ms} ms</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#f0eee9]">
              <div
                className={`h-full rounded-full ${r.color}`}
                style={{ width: `${Math.max(2, (r.ms / t.total) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11.5px] leading-relaxed text-inksoft">
        The user hears nothing until all three finish. That&apos;s the number to
        attack if the interviewer asks &ldquo;how would you make this feel
        faster?&rdquo;
      </p>
    </div>
  );
}
