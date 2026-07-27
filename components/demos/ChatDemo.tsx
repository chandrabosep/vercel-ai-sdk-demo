"use client";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 02 demo — `useChat`, the hook you will 100% be asked about
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  Four things changed in AI SDK v5+ that break every old tutorial:
 *
 *   1. `useChat` no longer manages the input for you.
 *      OLD: const { input, handleInputChange, handleSubmit } = useChat()
 *      NEW: you own `useState` for the input, and call `sendMessage({ text })`
 *
 *   2. Messages have `parts[]`, not `content`.
 *      A message can contain text AND tool calls AND files, so you map over
 *      `message.parts` and switch on `part.type`.
 *
 *   3. `isLoading` is gone. Use `status`:
 *      "ready" | "submitted" | "streaming" | "error"
 *
 *   4. The endpoint is configured with a transport object, not `api: "..."`.
 */

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";

export default function ChatDemo() {
  /* ── 1. Wire the hook to our route handler ────────────────────────────── */
  const { messages, sendMessage, status, error, stop, regenerate, setMessages } =
    useChat({
      transport: new DefaultChatTransport({ api: "/api/chat" }),
    });

  /* ── 2. You own the input state now ───────────────────────────────────── */
  const [input, setInput] = useState("");

  const busy = status === "submitted" || status === "streaming";
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  return (
    <div className="flex h-[460px] flex-col overflow-hidden rounded-xl border border-line bg-white">
      {/* status bar — shows the `status` value live so you can watch it change */}
      <div className="flex items-center justify-between border-b border-line bg-[#faf9f6] px-3 py-1.5">
        <span className="font-mono text-[11px] text-inksoft">
          status:{" "}
          <span
            className={
              status === "streaming"
                ? "text-emerald-600"
                : status === "error"
                  ? "text-red-600"
                  : "text-accent"
            }
          >
            {status}
          </span>
        </span>
        <div className="flex gap-2">
          {busy && (
            <button
              onClick={() => stop()}
              className="rounded border border-line px-2 py-0.5 text-[11px] hover:border-red-400 hover:text-red-600"
            >
              stop()
            </button>
          )}
          {messages.length > 0 && !busy && (
            <>
              <button
                onClick={() => regenerate()}
                className="rounded border border-line px-2 py-0.5 text-[11px] hover:border-accent hover:text-accent"
              >
                regenerate()
              </button>
              <button
                onClick={() => setMessages([])}
                className="rounded border border-line px-2 py-0.5 text-[11px] hover:border-accent hover:text-accent"
              >
                clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── 3. Render messages by mapping over parts[] ───────────────────── */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="pt-16 text-center text-[13px] text-inksoft">
            Ask something and watch the words arrive one chunk at a time.
            <div className="mt-2 text-[11px]">
              try: “explain streaming vs blocking like I&apos;m five”
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className="space-y-1">
              {/* Some models (like gpt-oss) stream their THINKING first, as
                  `reasoning` parts, before any text. If you only render
                  `text` parts the UI looks frozen for a second or two.
                  This is exactly why v5+ made messages a list of parts. */}
              {m.parts.map((part, i) =>
                part.type === "reasoning" && part.text?.trim() ? (
                  <details
                    key={`r${i}`}
                    className="mb-1 rounded-lg bg-[#faf9f6] px-2.5 py-1.5 text-[11.5px] text-inksoft ring-1 ring-line"
                  >
                    <summary className="cursor-pointer select-none">
                      💭 thinking
                    </summary>
                    <div className="mt-1 whitespace-pre-wrap opacity-80">
                      {part.text}
                    </div>
                  </details>
                ) : null,
              )}
            <div
              className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
            >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed ${
                m.role === "user"
                  ? "bg-accent text-white"
                  : "bg-[#f4f2ee] text-ink"
              }`}
            >
              {/* A message is a LIST of parts. Text is just one kind. */}
              {m.parts.map((part, i) =>
                part.type === "text" ? (
                  <span key={i} className="whitespace-pre-wrap">
                    {part.text}
                  </span>
                ) : null,
              )}
              </div>
            </div>
          </div>
        ))}

        {status === "submitted" && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-[#f4f2ee] px-3.5 py-2 text-[13px] text-inksoft">
              <span className="blink">▍</span> waiting for first chunk…
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-800 ring-1 ring-red-200">
            {error.message}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── 4. Your own form, calling sendMessage() ──────────────────────── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          sendMessage({ text: input }); // ← the v5+ API
          setInput("");
        }}
        className="flex gap-2 border-t border-line bg-[#faf9f6] p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message…"
          className="flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
