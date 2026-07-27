"use client";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 08 demo — speech WITHOUT any API key, using the browser itself
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  Two Web APIs that have nothing to do with the AI SDK:
 *
 *    window.SpeechRecognition   — free STT, streams interim results, but is
 *                                 Chrome/Edge/Safari only and sends audio to
 *                                 the browser vendor's servers.
 *    window.speechSynthesis     — free TTS, works everywhere, robotic voices.
 *
 *  Why this page exists:
 *   • It's your fallback if the interview's API key doesn't work.
 *   • "When would you NOT use the AI SDK for speech?" is a great answer to
 *     have ready: prototypes, offline, zero-cost, instant interim transcripts.
 *   • The real trade-off is accuracy, language coverage and browser support.
 */

import { useEffect, useRef, useState } from "react";

/* The Web Speech API isn't in TypeScript's DOM lib, so declare what we use. */
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<
    ArrayLike<{ transcript: string }> & { isFinal: boolean }
  >;
};

export default function BrowserSpeechDemo() {
  /* ── STT half ─────────────────────────────────────────────────────────── */
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [final, setFinal] = useState("");
  const [interim, setInterim] = useState("");
  const [sttError, setSttError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
      | (new () => SpeechRecognitionLike)
      | undefined;
    setSupported(Boolean(Ctor));
    if (!Ctor) return;

    const r = new Ctor();
    r.continuous = true;
    r.interimResults = true; // ← this is what makes it feel instant
    r.lang = "en-US";

    r.onresult = (e) => {
      let fin = "";
      let int = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0].transcript;
        if (res.isFinal) fin += text;
        else int += text;
      }
      if (fin) setFinal((p) => p + fin);
      setInterim(int);
    };
    r.onerror = (e) => {
      setSttError(e.error);
      setListening(false);
    };
    r.onend = () => setListening(false);

    recRef.current = r;
    return () => r.stop();
  }, []);

  /* ── TTS half ─────────────────────────────────────────────────────────── */
  const [ttsText, setTtsText] = useState(
    "This voice is generated entirely by your browser. It costs nothing and works offline.",
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [rate, setRate] = useState(1);

  useEffect(() => {
    const load = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length) {
        setVoices(v);
        setVoiceName((n) => n || v.find((x) => x.default)?.name || v[0].name);
      }
    };
    load();
    // Chrome populates voices asynchronously.
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  function speak() {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(ttsText);
    const v = voices.find((x) => x.name === voiceName);
    if (v) u.voice = v;
    u.rate = rate;
    window.speechSynthesis.speak(u);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* ── STT card ───────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-line bg-white p-4">
        <div className="mb-1 text-[13px] font-bold">
          window.SpeechRecognition
        </div>
        <div className="mb-3 text-[11.5px] text-inksoft">
          Free STT with live interim results. Chrome / Edge / Safari.
        </div>

        {supported === false ? (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900 ring-1 ring-amber-200">
            Your browser doesn&apos;t support this API. Try Chrome — or use
            lesson 03&apos;s Whisper approach, which works everywhere.
          </div>
        ) : (
          <>
            <button
              onClick={() => {
                if (listening) {
                  recRef.current?.stop();
                } else {
                  setFinal("");
                  setInterim("");
                  setSttError(null);
                  recRef.current?.start();
                  setListening(true);
                }
              }}
              className={`w-full rounded-lg px-4 py-2 text-sm font-semibold text-white transition ${
                listening ? "bg-red-600" : "bg-accent hover:bg-indigo-800"
              }`}
            >
              {listening ? "■ Stop listening" : "🎙 Start listening"}
            </button>

            <div className="mt-3 min-h-24 rounded-lg border border-line bg-[#fbfaf7] p-3 text-[13.5px] leading-relaxed">
              {final || interim ? (
                <>
                  <span>{final}</span>
                  {/* interim = not yet confirmed. Greyed out on purpose. */}
                  <span className="text-inksoft opacity-60">{interim}</span>
                </>
              ) : (
                <span className="text-inksoft">
                  Start talking — words appear instantly, grey ones are
                  &ldquo;interim&rdquo; and may still change.
                </span>
              )}
            </div>
            {sttError && (
              <div className="mt-2 text-[12px] text-red-700">
                error: {sttError}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── TTS card ───────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-line bg-white p-4">
        <div className="mb-1 text-[13px] font-bold">window.speechSynthesis</div>
        <div className="mb-3 text-[11.5px] text-inksoft">
          Free TTS built into every browser. {voices.length} voices found.
        </div>

        <textarea
          value={ttsText}
          onChange={(e) => setTtsText(e.target.value)}
          rows={3}
          className="w-full resize-y rounded-lg border border-line bg-white px-3 py-2 text-[13px] outline-none focus:border-accent"
        />

        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <select
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            className="rounded-lg border border-line bg-white px-2 py-1.5 text-[12px]"
          >
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
          <label className="text-[11px] text-inksoft">
            rate {rate.toFixed(1)}×
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-indigo-700"
            />
          </label>
        </div>

        <div className="mt-2 flex gap-2">
          <button
            onClick={speak}
            className="flex-1 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800"
          >
            🔊 Speak
          </button>
          <button
            onClick={() => window.speechSynthesis.cancel()}
            className="rounded-lg border border-line px-3 py-2 text-sm text-inksoft hover:border-accent"
          >
            Stop
          </button>
        </div>
      </div>
    </div>
  );
}
