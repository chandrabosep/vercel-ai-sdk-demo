/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 06 — Structured output with Zod
 *  POST /api/object   { text }  →  a typed, validated object
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  The problem: `generateText` gives you a string. Strings are useless if you
 *  need to put the answer in a database, a table, or an if-statement.
 *
 *  The fix: describe the shape you want with Zod. The SDK converts your schema
 *  to JSON Schema, sends it to the model, then PARSES AND VALIDATES the reply.
 *  If it doesn't match, you get an error instead of silently-wrong data.
 *
 *  Two ways to do this in v7 — both shown below.
 */

import { generateObject } from "ai";
import { z } from "zod";
import { chatModel, errorResponse, hasApiKey, noKeyResponse } from "@/lib/ai";

export const maxDuration = 30;

/* ── The schema IS the prompt ─────────────────────────────────────────────
   Every `.describe()` is sent to the model. Treat them as instructions —
   vague descriptions are the usual cause of bad structured output.        */
const CallNoteSchema = z.object({
  summary: z.string().describe("One sentence summary of the whole call."),
  sentiment: z
    .enum(["positive", "neutral", "negative"])
    .describe("Overall mood of the customer."),
  urgency: z.number().int().min(1).max(5).describe("1 = whenever, 5 = drop everything."),
  callerName: z.string().nullable().describe("Caller's name, or null if never stated."),
  actionItems: z
    .array(
      z.object({
        task: z.string().describe("What needs to be done, imperative voice."),
        owner: z.enum(["us", "customer"]).describe("Who has to do it."),
      }),
    )
    .describe("Concrete follow-ups. Empty array if there are none."),
  topics: z.array(z.string()).max(5).describe("Up to 5 short topic tags."),
});

export async function POST(req: Request) {
  if (!hasApiKey()) return noKeyResponse();

  try {
    const { text } = await req.json();

    // ── OPTION A: `generateObject` — dedicated, simplest to read ────────────
    const result = await generateObject({
      model: chatModel(),
      schema: CallNoteSchema,
      instructions:
        "You extract structured notes from customer support call transcripts. " +
        "Never invent facts that are not in the transcript.",
      prompt: text,
    });

    // `result.object` is FULLY TYPED — hover it in VS Code and you'll see
    // the exact shape of CallNoteSchema. No `as any`, no manual JSON.parse.
    return Response.json({ object: result.object, usage: result.usage });

    // ── OPTION B: `generateText` + `Output.object` ──────────────────────────
    // Newer, and the one to mention if they ask about combining structured
    // output WITH tool calling in the same request:
    //
    //   import { generateText, Output } from "ai";
    //   const { output } = await generateText({
    //     model: chatModel(),
    //     output: Output.object({ schema: CallNoteSchema }),
    //     prompt: text,
    //   });
  } catch (err) {
    // A Zod validation failure lands here too — the model returned something
    // that didn't fit the schema. In production you'd retry once.
    return errorResponse(err);
  }
}
