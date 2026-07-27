"use client";

/**
 * LESSON 03 demo — record from the mic, POST the blob, show the transcript.
 * Server half lives in app/api/stt/route.ts
 */

import { useState } from "react";
import { useRecorder } from "../useRecorder";

type Result = {
  text: string;
  language?: string;
  durationInSeconds?: number;
  bytes: number;
  mimeType: string;
  segments?: { text: string; startSecond?: number; endSecond?: number }[];
};

export default function SttDemo() {
  const rec = useRecorder();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [clipUrl, setClipUrl] = useState<string | null>(null);

  async function send(blob: Blob) {
    setBusy(true);
    setErr(null);
    try {
      // ── The key bit: multipart/form-data, NOT JSON ───────────────────────
      const fd = new FormData();
      fd.append("audio", blob, "recording.webm");

      // Do NOT set Content-Type yourself — the browser must add the
      // multipart boundary. Setting it manually is a very common bug.
      const res = await fetch("/api/stt", { method: "POST", body: fd });
      // ─────────────────────────────────────────────────────────────────────

      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Transcription failed");
      setResult(data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function toggle() {
    if (rec.isRecording) {
      const blob = await rec.stop();
      if (!blob) return setErr("Nothing was recorded — try again.");
      setClipUrl(URL.createObjectURL(blob)); // so you can replay what you said
      await send(blob);
    } else {
      setResult(null);
      setClipUrl(null);
      await rec.start();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-white py-8">
        <button
          onClick={toggle}
          disabled={busy || rec.state === "requesting"}
          className={`flex h-20 w-20 items-center justify-center rounded-full text-3xl transition disabled:opacity-40 ${
            rec.isRecording
              ? "recording bg-red-600 text-white"
              : "bg-accent text-white hover:bg-indigo-800"
          }`}
        >
          {rec.isRecording ? "■" : "🎙"}
        </button>
        <div className="text-center">
          <div className="text-[13px] font-semibold">
            {rec.state === "requesting"
              ? "Allow the microphone…"
              : rec.isRecording
                ? `Recording — ${rec.seconds}s (click to stop)`
                : busy
                  ? "Uploading + transcribing…"
                  : "Click and say a sentence"}
          </div>
          <div className="mt-0.5 text-[11px] text-inksoft">
            MediaRecorder → Blob → FormData → /api/stt → transcribe()
          </div>
        </div>
      </div>

      {rec.error && (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900 ring-1 ring-amber-200">
          Mic blocked: {rec.error}. Allow it in the address bar, then reload.
        </div>
      )}
      {err && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">
          {err}
        </div>
      )}

      {clipUrl && (
        <div className="rounded-lg border border-line bg-white p-3">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-inksoft">
            what you sent
          </div>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio controls src={clipUrl} className="w-full" />
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <div className="rounded-lg border border-line bg-white p-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-inksoft">
              result.text
            </div>
            <p className="text-[15px] leading-relaxed">{result.text || "(silence)"}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["language", result.language ?? "—"],
              ["duration", result.durationInSeconds ? `${result.durationInSeconds.toFixed(1)}s` : "—"],
              ["upload size", `${(result.bytes / 1024).toFixed(0)} KB`],
              ["mime type", result.mimeType.split(";")[0]],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-white px-3 py-2">
                <div className="text-[10px] uppercase tracking-wide text-inksoft">{k}</div>
                <div className="font-mono text-[12px]">{v}</div>
              </div>
            ))}
          </div>

          {!!result.segments?.length && (
            <details className="rounded-lg border border-line bg-white px-3 py-2">
              <summary className="cursor-pointer text-[12px] font-semibold text-inksoft">
                result.segments — timestamped chunks (how you build captions)
              </summary>
              <div className="mt-2 space-y-1">
                {result.segments.map((s, i) => (
                  <div key={i} className="flex gap-2 text-[12px]">
                    <span className="shrink-0 font-mono text-inksoft">
                      {(s.startSecond ?? 0).toFixed(1)}s
                    </span>
                    <span>{s.text}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
