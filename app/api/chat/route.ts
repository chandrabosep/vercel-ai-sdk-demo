/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 02 — streamText, the endpoint `useChat` talks to
 *  POST /api/chat   { messages: UIMessage[] }  →  a streaming Response
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  This is THE most-asked-about file in any AI SDK interview. Learn its shape.
 *
 *  There are two different message formats and mixing them up is the #1 bug:
 *
 *    UIMessage    — what the browser/`useChat` holds. Rich: has `id`, `role`,
 *                   and a `parts[]` array (text parts, tool parts, files…).
 *    ModelMessage — what the LLM provider wants. Plain: `{ role, content }`.
 *
 *  `convertToModelMessages()` is the bridge. It is `await`-ed in v7.
 */

import {
  convertToModelMessages,
  streamText,
  type UIMessage,
} from "ai";
import { chatModel, errorResponse, hasApiKey, noKeyResponse } from "@/lib/ai";

// Give the stream up to 30s on serverless platforms (Vercel reads this).
export const maxDuration = 30;

export async function POST(req: Request) {
  if (!hasApiKey()) return noKeyResponse();

  try {
    // 1. useChat POSTs the WHOLE conversation every time. There is no session
    //    on the server — it is stateless. If you want persistence, you save
    //    `messages` to a DB yourself.
    const { messages }: { messages: UIMessage[] } = await req.json();

    // 2. Kick off the stream. Note: NO `await` here — `streamText` returns
    //    immediately with a result object full of streams/promises.
    const result = streamText({
      model: chatModel(),
      instructions:
        "You are a concise, friendly assistant helping someone prepare for a " +
        "technical interview. Keep answers under 120 words unless asked for more.",
      messages: await convertToModelMessages(messages),
    });

    // 3. Turn it into an HTTP streaming response in the exact wire format
    //    `useChat` knows how to parse. One line, and the UI just works.
    return result.toUIMessageStreamResponse();
  } catch (err) {
    return errorResponse(err);
  }
}
