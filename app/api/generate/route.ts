/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 01 — generateText
 *  POST /api/generate   { prompt, instructions? }  →  { text, usage }
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  The simplest AI SDK call there is. Waits for the FULL answer, then returns
 *  it in one go. Use it when you don't need a typewriter effect: summarising,
 *  classifying, rewriting, background jobs.
 */

import { generateText } from "ai";
import { chatModel, errorResponse, hasApiKey, noKeyResponse } from "@/lib/ai";

// Route Handlers are Node/Edge server code. Nothing here reaches the browser.
export async function POST(req: Request) {
  if (!hasApiKey()) return noKeyResponse();

  try {
    const { prompt, instructions } = await req.json();

    // ── THE ONE CALL THAT MATTERS ───────────────────────────────────────────
    const result = await generateText({
      model: chatModel(), //  resolved in lib/ai.ts — Groq or Gateway
      instructions, //  the "system prompt" — the model's persona/rules
      prompt, //  the user's actual question
    });
    // ────────────────────────────────────────────────────────────────────────
    //  `instructions` used to be called `system` in AI SDK v5 and earlier.
    //  `system` still works as a deprecated alias, so old tutorials won't break.

    return Response.json({
      text: result.text, // the generated string
      usage: result.usage, // { inputTokens, outputTokens, totalTokens }
      finishReason: result.finishReason, // "stop" | "length" | "tool-calls" | ...
    });
  } catch (err) {
    return errorResponse(err);
  }
}
