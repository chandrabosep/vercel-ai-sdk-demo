/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 05 — The full voice loop, in ONE request
 *  POST /api/voice   multipart { audio: Blob, history: string(JSON), voice? }
 *              →   { transcript, reply, audioBase64, timings }
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *      🎙️  mic bytes
 *        └─▶ 1. transcribe()      speech  →  text     ("what did they say?")
 *              └─▶ 2. generateText()  text  →  text    ("what should we answer?")
 *                    └─▶ 3. generateSpeech() text → speech ("say it out loud")
 *                          └─▶ 🔊 back to the browser
 *
 *  Three AI SDK calls, chained. That's a voice assistant. Really.
 *
 *  ── Design decision worth explaining out loud in the interview ────────────
 *  We do all three hops server-side in one round trip. Pros: one network call,
 *  the API key never leaves the server, easy to reason about. Con: the user
 *  waits for the whole chain before hearing anything.
 *
 *  To make it feel faster you would (a) stream the LLM step and start TTS on
 *  the first sentence, or (b) use a realtime speech-to-speech model. Say that
 *  and you've answered the follow-up before they ask it.
 */

import { generateSpeech, generateText, transcribe, type ModelMessage } from "ai";
import { VOICES, chatModel, errorResponse, hasTtsKey, noKeyResponse, sttModel, ttsModel } from "@/lib/ai";

export const maxDuration = 90;

const SYSTEM = [
  "You are a warm, quick voice assistant.",
  "Your reply will be READ ALOUD, so:",
  "- keep it to 1-3 short sentences",
  "- no markdown, no bullet points, no emoji, no code blocks",
  "- write numbers as words when it reads better",
  "If the user's message is empty or unintelligible, say so briefly and ask them to repeat.",
].join("\n");

export async function POST(req: Request) {
  if (!hasTtsKey()) return noKeyResponse("tts");

  try {
    const form = await req.formData();
    const file = form.get("audio");
    const voice = String(form.get("voice") ?? "alloy");
    const safeVoice = (VOICES as readonly string[]).includes(voice) ? voice : "alloy";

    // Previous turns, so the assistant remembers the conversation.
    // Sent as a JSON string because FormData values are strings or files.
    const history: ModelMessage[] = JSON.parse(
      String(form.get("history") ?? "[]"),
    );

    if (!(file instanceof File)) {
      return Response.json(
        { error: "bad-request", message: "Expected an `audio` file field." },
        { status: 400 },
      );
    }

    const t0 = Date.now();

    /* ── STEP 1 — SPEECH TO TEXT ─────────────────────────────────────────── */
    const stt = await transcribe({
      model: sttModel(),
      audio: new Uint8Array(await file.arrayBuffer()),
    });
    const t1 = Date.now();

    const transcript = stt.text.trim();

    /* ── STEP 2 — THINK (LLM) ────────────────────────────────────────────── */
    // We append the fresh transcript to the running history and send the lot.
    const messages: ModelMessage[] = [
      ...history,
      { role: "user", content: transcript || "(silence)" },
    ];

    const llm = await generateText({
      model: chatModel(),
      instructions: SYSTEM,
      messages,
    });
    const t2 = Date.now();

    const reply = llm.text.trim();

    /* ── STEP 3 — TEXT TO SPEECH ─────────────────────────────────────────── */
    const speech = await generateSpeech({
      model: ttsModel(),
      text: reply,
      voice: safeVoice,
    });
    const t3 = Date.now();

    /* ── Send everything back in one JSON payload ─────────────────────────── */
    // base64 so text + audio can travel together. ~33% bigger than raw bytes,
    // which is fine for a few seconds of speech.
    return Response.json({
      transcript,
      reply,
      audioBase64: speech.audio.base64,
      audioMediaType: speech.audio.mediaType ?? "audio/mpeg",
      // The next request should send this back as `history`.
      history: [...messages, { role: "assistant", content: reply }],
      timings: {
        stt: t1 - t0,
        llm: t2 - t1,
        tts: t3 - t2,
        total: t3 - t0,
      },
      usage: llm.usage,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
