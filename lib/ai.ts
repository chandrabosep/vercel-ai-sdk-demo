/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  lib/ai.ts  —  the ONE file that decides which AI provider everything uses.
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  Every route in this app imports `chatModel()`, `sttModel()` or `ttsModel()`
 *  from here. Nothing else knows or cares which company is behind them.
 *  THAT is the entire selling point of the AI SDK, and this file is the proof:
 *  swap a provider here and seven route handlers keep working untouched.
 *
 *  ── Two ways to name a model ──────────────────────────────────────────────
 *
 *  1. A PLAIN STRING — "openai/tts-1"
 *     Routes through the Vercel AI Gateway, which the `ai` package uses as its
 *     default "global provider". One key (AI_GATEWAY_API_KEY) reaches every
 *     company, and you install NO provider packages.
 *
 *  2. A MODEL OBJECT — groq("llama-3.3-70b-versatile")
 *     Talks to that company directly. Needs their package (@ai-sdk/groq) and
 *     their key (GROQ_API_KEY).
 *
 *  Both are valid. Most tutorials show #2; #1 is newer and shorter.
 *
 *  ── Why this app uses BOTH ────────────────────────────────────────────────
 *
 *    Groq    → chat + speech-to-text.  Genuinely free, and very fast
 *              (whisper-large-v3-turbo transcribed a 3s clip in ~320ms).
 *              But Groq has NO text-to-speech model.
 *    Gateway → text-to-speech, because someone has to do it. Costs about
 *              $0.0015 per spoken sentence, and you have $5 of free credit.
 *
 *  Set GROQ_API_KEY and you get the free path automatically. Remove it and
 *  everything falls back to the Gateway. Look at how few lines that takes.
 *
 *  ⚠️  NO "use client" in this file — it reads process.env, so it is SERVER
 *      ONLY. Importing it from a "use client" component would ship your keys
 *      to the browser.
 */

import { createGroq } from "@ai-sdk/groq";

/* ── Which keys do we actually have? ─────────────────────────────────────── */
const groqKey = process.env.GROQ_API_KEY?.trim();
const gatewayKey = process.env.AI_GATEWAY_API_KEY?.trim();

/** True when we can use the free Groq path for chat + transcription. */
export const useGroq = Boolean(groqKey);

const groq = createGroq({ apiKey: groqKey ?? "" });

/* ── Model IDs, in one place ─────────────────────────────────────────────── */
export const MODELS = {
  // Groq — free tier, generous limits, very fast.
  // NOTE: gpt-oss-20b is chosen because it supports BOTH tool calling and
  // structured outputs (json_schema). llama-3.3-70b-versatile is also free and
  // great at chat, but generateObject() fails on it with
  // "This model does not support response format json_schema".
  groqChat: process.env.GROQ_CHAT_MODEL ?? "openai/gpt-oss-20b",
  groqStt: process.env.GROQ_STT_MODEL ?? "whisper-large-v3-turbo",

  // Gateway — "company/model" strings. Used when there's no Groq key,
  // and always for text-to-speech (Groq doesn't do TTS).
  gatewayChat: process.env.AI_CHAT_MODEL ?? "openai/gpt-4o-mini",
  gatewayStt: process.env.AI_STT_MODEL ?? "openai/whisper-1",
  gatewayTts: process.env.AI_TTS_MODEL ?? "openai/tts-1",
} as const;

/* ── The three resolvers every route uses ────────────────────────────────── */
/**
 * Notice the return types: a model OBJECT from Groq, or a plain STRING for the
 * Gateway. `generateText`, `transcribe` and `generateSpeech` all accept either,
 * which is why the routes don't need to care.
 */
export const chatModel = () =>
  useGroq ? groq(MODELS.groqChat) : MODELS.gatewayChat;

export const sttModel = () =>
  useGroq ? groq.transcription(MODELS.groqStt) : MODELS.gatewayStt;
//         ↑ NOTE: `.transcription(...)`, not `groq(...)`.
//           Different KINDS of model need different factories. Calling
//           groq("whisper-large-v3-turbo") gives you a *chat* model and fails
//           with a confusing error. Same idea as openai.speech() below.

export const ttsModel = () => MODELS.gatewayTts; // Groq has no TTS model

/** Human-readable label for the UI, so you can see what's actually running. */
export const activeSetup = () => ({
  chat: useGroq ? `groq / ${MODELS.groqChat}` : `gateway / ${MODELS.gatewayChat}`,
  stt: useGroq ? `groq / ${MODELS.groqStt}` : `gateway / ${MODELS.gatewayStt}`,
  tts: `gateway / ${MODELS.gatewayTts}`,
});

/** Voices supported by openai/tts-1. Used by the dropdowns in the demos. */
export const VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;
export type Voice = (typeof VOICES)[number];

/* ── Key checks + friendly errors ────────────────────────────────────────── */
/** Chat + STT work with EITHER key. */
export const hasApiKey = () => Boolean(groqKey || gatewayKey);
/** TTS specifically needs the Gateway key. */
export const hasTtsKey = () => Boolean(gatewayKey);

export const noKeyResponse = (what: "any" | "tts" = "any") =>
  Response.json(
    {
      error: "missing-api-key",
      message:
        what === "tts"
          ? "Text-to-speech needs AI_GATEWAY_API_KEY in .env.local (Groq has no TTS model). Add it and restart `npm run dev`. Lesson 08 does speech with zero keys if you're stuck."
          : "No API key found. Put GROQ_API_KEY (free) or AI_GATEWAY_API_KEY in .env.local, then restart `npm run dev` — Next.js only reads env vars at boot.",
    },
    { status: 503 },
  );

/**
 * Turns any thrown error into JSON the UI can render.
 * A production app would NOT leak `err.message` to the client — but while
 * learning (and during a live interview) seeing the real error is worth a lot.
 */
export const errorResponse = (err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error("[ai-crash-course]", message);

  // The single most likely failure tomorrow, so name it explicitly.
  const hint = /rate.?limit/i.test(message)
    ? " — you've hit the provider's free-tier rate limit. Wait a minute, or set GROQ_API_KEY to use the free Groq path."
    : "";

  return Response.json({ error: "ai-error", message: message + hint }, { status: 500 });
};
