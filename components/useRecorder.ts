"use client";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  useRecorder — the browser half of speech-to-text
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  There is NO AI SDK code in this file. Recording audio is plain Web APIs:
 *
 *    navigator.mediaDevices.getUserMedia({ audio: true })  → mic permission
 *    new MediaRecorder(stream)                             → the recorder
 *    recorder.ondataavailable                              → chunks arrive
 *    new Blob(chunks, { type })                            → the finished clip
 *
 *  Interviewers like it when you can separate "browser problem" from
 *  "AI SDK problem". This is the browser problem, solved once and reused by
 *  lessons 03 and 05.
 */

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "requesting" | "recording" | "denied";

export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Where `stop()` delivers the finished blob.
  const resolveRef = useRef<((b: Blob | null) => void) | null>(null);

  /** Release the mic so the browser's red "recording" dot goes away. */
  const cleanup = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    setError(null);
    setSeconds(0);
    setState("requesting");

    try {
      // 1. Ask for the microphone. Browsers only allow this on https or
      //    localhost — which is why it works in `npm run dev`.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      // 2. Pick a container the browser actually supports.
      //    Chrome/Edge → webm/opus. Safari → mp4. Whisper accepts both.
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ].find((t) => MediaRecorder.isTypeSupported(t));

      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      recorderRef.current = recorder;
      chunksRef.current = [];

      // 3. Audio arrives in chunks while recording — collect them.
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      // 4. On stop, glue the chunks into one Blob and hand it to the caller.
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        resolveRef.current?.(blob.size > 0 ? blob : null);
        resolveRef.current = null;
        cleanup();
        setState("idle");
      };

      recorder.start();
      setState("recording");
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch (err) {
      // Most common cause: the user clicked "Block" on the mic prompt.
      setError(
        err instanceof Error ? err.message : "Could not access the microphone",
      );
      setState("denied");
      cleanup();
    }
  }, [cleanup]);

  /** Stops recording and resolves with the recorded Blob (or null). */
  const stop = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const rec = recorderRef.current;
      if (!rec || rec.state === "inactive") return resolve(null);
      resolveRef.current = resolve;
      rec.stop(); // triggers recorder.onstop above
    });
  }, []);

  return { state, seconds, error, start, stop, isRecording: state === "recording" };
}
