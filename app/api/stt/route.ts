/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 03 — Speech to Text  (STT / transcription)
 *  POST /api/stt   multipart/form-data { audio: Blob }  →  { text, ... }
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  The browser records audio with MediaRecorder and sends the raw Blob here.
 *  We hand the bytes to a transcription model and get text back.
 *
 *  Why multipart/form-data instead of JSON?
 *  Audio is binary. Stuffing it into JSON means base64, which inflates it ~33%
 *  and is slower. `FormData` sends raw bytes — and Next.js Route Handlers
 *  parse it natively with `await req.formData()`.
 */

import { transcribe } from "ai";
import { errorResponse, hasApiKey, noKeyResponse, sttModel } from "@/lib/ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!hasApiKey()) return noKeyResponse();

  try {
    // 1. Pull the file out of the multipart body.
    const form = await req.formData();
    const file = form.get("audio");

    if (!(file instanceof File)) {
      return Response.json(
        { error: "bad-request", message: "Expected an `audio` file field." },
        { status: 400 },
      );
    }

    // 2. Convert Blob → Uint8Array. `transcribe` also accepts ArrayBuffer,
    //    Buffer, a base64 string, or a URL — Uint8Array is the safe default.
    const audio = new Uint8Array(await file.arrayBuffer());

    // ── THE ONE CALL THAT MATTERS ───────────────────────────────────────────
    const result = await transcribe({
      model: sttModel(), // a TRANSCRIPTION model — see lib/ai.ts
      audio,
    });
    // ────────────────────────────────────────────────────────────────────────
    //  In AI SDK v5/v6 this was `experimental_transcribe`. In v7 it graduated
    //  to plain `transcribe`. If a tutorial shows the experimental_ name,
    //  it's an older version — the arguments are identical.

    return Response.json({
      text: result.text, // "Hello, can you hear me?"
      language: result.language, // "en"  (if the model reports it)
      durationInSeconds: result.durationInSeconds,
      segments: result.segments?.slice(0, 20) ?? [], // timestamped chunks
      bytes: audio.byteLength,
      mimeType: file.type, // usually "audio/webm;codecs=opus"
    });
  } catch (err) {
    return errorResponse(err);
  }
}
