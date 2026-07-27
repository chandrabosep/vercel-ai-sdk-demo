/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 07 — Tool calling (a.k.a. function calling)
 *  POST /api/tools   { messages: UIMessage[] }  →  streaming Response
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  A model can't check the weather or read your database. Tools fix that.
 *
 *  The loop the SDK runs for you:
 *    1. You send the prompt + a list of tools (name, description, inputSchema).
 *    2. The model replies "call `getWeather` with { city: 'Paris' }".
 *    3. The SDK validates those args against your Zod schema, then runs your
 *       `execute` function.
 *    4. The result is fed back to the model as a new message.
 *    5. The model writes the final human answer.  ← this is step 2 of the loop
 *
 *  Steps 3-5 only happen if you allow more than one step:
 *      stopWhen: isStepCount(5)
 *  Forget it and you get an empty reply with a tool call and nothing else.
 *  That is the classic tool-calling bug.
 */

import { convertToModelMessages, isStepCount, streamText, tool, type UIMessage } from "ai";
import { z } from "zod";
import { chatModel, errorResponse, hasApiKey, noKeyResponse } from "@/lib/ai";

export const maxDuration = 45;

/* ── Fake "backend" so the demo works with no external API keys ───────────── */
const CITY_WEATHER: Record<string, { c: number; sky: string }> = {
  london: { c: 12, sky: "drizzle" },
  paris: { c: 17, sky: "cloudy" },
  bengaluru: { c: 26, sky: "warm and hazy" },
  bangalore: { c: 26, sky: "warm and hazy" },
  "new york": { c: 8, sky: "clear and cold" },
  tokyo: { c: 21, sky: "sunny" },
};

export async function POST(req: Request) {
  if (!hasApiKey()) return noKeyResponse();

  try {
    const { messages }: { messages: UIMessage[] } = await req.json();

    const result = streamText({
      model: chatModel(),
      instructions:
        "You are a helpful assistant. Use the tools when they apply. " +
        "After a tool returns, always explain the result in plain language.",
      messages: await convertToModelMessages(messages),

      /* ── The tools ──────────────────────────────────────────────────────── */
      tools: {
        // The KEY ("getWeather") is the name the model sees. Make it verb-like.
        getWeather: tool({
          // The description is prompt engineering. This is how the model
          // decides whether to call it. Be specific about WHEN to use it.
          description:
            "Get the current weather for a city. Use whenever the user asks " +
            "about weather, temperature, or what to wear somewhere.",

          // v7 calls this `inputSchema`. (It was `parameters` up to v4.)
          inputSchema: z.object({
            city: z.string().describe("City name, e.g. 'Paris' or 'Tokyo'"),
          }),

          // Your actual code. Async is fine — hit a DB, call an API, anything.
          execute: async ({ city }) => {
            const hit = CITY_WEATHER[city.trim().toLowerCase()];
            if (!hit) {
              // Returning an error OBJECT (not throwing) lets the model
              // recover gracefully and tell the user what went wrong.
              return { found: false, city, known: Object.keys(CITY_WEATHER) };
            }
            return { found: true, city, celsius: hit.c, conditions: hit.sky };
          },
        }),

        convertCurrency: tool({
          description:
            "Convert an amount between currencies using today's rate. " +
            "Supports USD, EUR, INR, GBP, JPY.",
          inputSchema: z.object({
            amount: z.number().describe("How much to convert"),
            from: z.enum(["USD", "EUR", "INR", "GBP", "JPY"]),
            to: z.enum(["USD", "EUR", "INR", "GBP", "JPY"]),
          }),
          execute: async ({ amount, from, to }) => {
            // Rates relative to USD. Static so the demo is deterministic.
            const perUsd = { USD: 1, EUR: 0.92, INR: 88.4, GBP: 0.79, JPY: 156.2 };
            const converted = (amount / perUsd[from]) * perUsd[to];
            return { amount, from, to, converted: Number(converted.toFixed(2)) };
          },
        }),
      },

      /* ── THE LINE PEOPLE FORGET ─────────────────────────────────────────── */
      // "Keep going for up to 5 steps." Without this the model calls the tool
      // and stops, so the user never sees a sentence.
      // v5/v6 spelled this `stopWhen: stepCountIs(5)`; older still: `maxSteps: 5`.
      stopWhen: isStepCount(5),
    });

    // `sendReasoning`/`sendSources` are optional extras; the default already
    // streams the tool calls and results so the UI can render them live.
    return result.toUIMessageStreamResponse();
  } catch (err) {
    return errorResponse(err);
  }
}
