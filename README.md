# Vercel AI SDK — crash course

A hands-on tour of the Vercel AI SDK, built around **speech (STT/TTS)**.
Ten pages. Each has a **working demo** plus **the exact code that makes it
work**, read live off disk — so the code on screen is always the real file.

```bash
npm run dev
```

Then open **http://localhost:3900** and click through `00 → 09` in the sidebar.

---

## If you only have 30 minutes

| Read | Why |
|---|---|
| **02 — streamText + useChat** | The pattern every AI SDK interview touches |
| **05 — Voice assistant** | STT → LLM → TTS. The likely build task |
| **09 — Cheat sheet** | Keep it open in a second tab |

---

## The one-paragraph summary

A **provider** gives you a **model**. The **core package** (`ai`) gives you
**functions** that take a model:

| Function | Does | Lesson |
|---|---|---|
| `generateText` | prompt → full string (waits) | 01 |
| `streamText` | prompt → stream of chunks | 02 |
| `transcribe` | audio → text (STT) | 03 |
| `generateSpeech` | text → audio (TTS) | 04 |
| `generateObject` | prompt → typed JSON, Zod-validated | 06 |
| `tool` | let the model call your functions | 07 |

All of them run **on the server**. `useChat` (from `@ai-sdk/react`) runs in the
**browser** and just `fetch`es your own route. Your API key never leaves the
server. That split is 90% of "full stack AI".

---

## Providers — and why this app uses two

Configured in one place: **`lib/ai.ts`**. Nothing else knows which company is
behind the models, which is exactly the SDK's selling point.

| | Provider | Model | Cost |
|---|---|---|---|
| Chat + tools | **Groq** | `openai/gpt-oss-20b` | free |
| Speech → text | **Groq** | `whisper-large-v3-turbo` | free, ~300ms |
| Text → speech | **AI Gateway** | `openai/tts-1` | ~$0.0015/sentence |

Groq's free tier is fast and generous but has **no TTS model**, so text-to-speech
goes through the Vercel AI Gateway. Delete `GROQ_API_KEY` from `.env.local` and
everything falls back to the Gateway automatically — that fallback is four lines
in `lib/ai.ts`, worth reading.

### Two ways to name a model

```ts
// 1. plain string  → routes via the Vercel AI Gateway (no provider package)
generateText({ model: "openai/gpt-4o-mini", prompt });

// 2. model object  → talks to that company directly (needs its package + key)
import { groq } from "@ai-sdk/groq";
generateText({ model: groq("openai/gpt-oss-20b"), prompt });
```

Most tutorials show #2. Knowing #1 exists is a good interview detail.

---

## Setup

`.env.local` (already filled in). **Restart the dev server after any change** —
Next.js only reads env vars at boot.

```bash
GROQ_API_KEY=gsk_...          # free: chat + speech-to-text
AI_GATEWAY_API_KEY=vck_...    # needed for text-to-speech
```

Get keys: [console.groq.com/keys](https://console.groq.com/keys) ·
[vercel.com/ai-gateway](https://vercel.com/ai-gateway)

**No key at all?** Lesson **08** does speech with zero keys using the browser's
built-in `SpeechRecognition` / `speechSynthesis`. That's also your backup plan
if a key dies mid-interview.

---

## Where things live

```
lib/ai.ts                  ← START HERE. Providers + models, one file.
app/api/generate/route.ts  ← 01  generateText
app/api/chat/route.ts      ← 02  streamText  (the useChat endpoint)
app/api/stt/route.ts       ← 03  transcribe
app/api/tts/route.ts       ← 04  generateSpeech
app/api/voice/route.ts     ← 05  all three chained
app/api/object/route.ts    ← 06  generateObject + Zod
app/api/tools/route.ts     ← 07  tool calling
components/useRecorder.ts  ← mic recording (pure Web API, no AI SDK)
components/demos/*.tsx     ← the UI for each lesson
app/lesson/*/page.tsx      ← the explanations
```

**The rule:** anything touching `process.env` or importing from `ai` goes in
`app/api/**/route.ts`. Anything with `useState` goes in a `"use client"`
component.

---

## Gotchas that will actually bite you

- **Rate limits.** Free tiers throttle hard. If calls suddenly fail with
  `GatewayRateLimitError`, wait a minute or switch to the Groq path.
- **`groq(...)` for transcription returns a _chat_ model.** Use
  `groq.transcription(...)`. The error talks about message formats, not model
  kinds, so it's genuinely confusing. (I hit this while building this app.)
- **Forgetting `stopWhen: isStepCount(5)`** with tools → the model calls the
  tool and stops, and the user sees an empty message.
- **`streamText` is not awaited.** `generateText` is.
- **Don't set `Content-Type` on a `FormData` fetch** — it breaks the multipart
  boundary.
- **This repo is AI SDK v7.** Most tutorials online are v3–v5. Lesson 09 has a
  rename table (`system`→`instructions`, `parameters`→`inputSchema`,
  `stepCountIs`→`isStepCount`, `message.content`→`message.parts`, …).

> Stuck on a version question? `node_modules/ai/docs/` ships the docs for the
> exact version installed — more reliable than anything on Google.
