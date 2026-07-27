/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 04 — Text to Speech  (TTS)
 *  POST /api/tts   { text, voice? }  →  raw audio/mpeg bytes
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  Note what we return: NOT JSON. We stream the mp3 bytes straight back with
 *  a `Content-Type: audio/mpeg` header. The browser can then do:
 *
 *      const blob = await res.blob();
 *      audio.src  = URL.createObjectURL(blob);
 *
 *  The alternative (return base64 inside JSON) is what /api/voice does, because
 *  there we need to send text AND audio together. Both are valid — know why
 *  you'd pick each.
 */

import { generateSpeech } from "ai";
import { VOICES, errorResponse, hasTtsKey, noKeyResponse, ttsModel } from "@/lib/ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!hasTtsKey()) return noKeyResponse("tts");

  try {
    const { text, voice = "alloy", speed = 1 } = await req.json();

    if (!text?.trim()) {
      return Response.json(
        { error: "bad-request", message: "`text` is required." },
        { status: 400 },
      );
    }

    // Never trust client input — clamp it to the list we know is valid.
    const safeVoice = VOICES.includes(voice) ? voice : "alloy";

    // ── THE ONE CALL THAT MATTERS ───────────────────────────────────────────
    const result = await generateSpeech({
      model: ttsModel(), // a SPEECH model — see lib/ai.ts
      text,
      voice: safeVoice,
      speed, // 0.25 – 4.0 for OpenAI
    });
    // ────────────────────────────────────────────────────────────────────────
    //  Was `experimental_generateSpeech` before AI SDK v7. Same arguments.

    // `result.audio` is a GeneratedFile: .uint8Array, .base64, .mediaType
    return new Response(new Uint8Array(result.audio.uint8Array), {
      headers: {
        "Content-Type": result.audio.mediaType ?? "audio/mpeg",
        "Content-Length": String(result.audio.uint8Array.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
