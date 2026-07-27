"use client";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  LESSON 07 demo — watch tool calls happen live
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  Same `useChat` as lesson 02, pointed at /api/tools. The only new thing is
 *  that we now render MORE than text parts.
 *
 *  A tool part's `type` is `tool-${toolName}` — e.g. "tool-getWeather".
 *  Its `state` walks through:
 *      input-streaming  → the model is still writing the arguments
 *      input-available  → args complete, your execute() is running
 *      output-available → execute() returned; `part.output` has the result
 *      output-error     → execute() threw; `part.errorText` says why
 *
 *  Rendering these states is what people mean by "generative UI": you can
 *  swap in a real weather card instead of the JSON blob below.
 */

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isToolUIPart } from "ai";
import { useState } from "react";

const EXAMPLES = [
  "What's the weather in Tokyo?",
  "Is it warmer in Paris or London right now?",
  "Convert 250 USD to INR, and tell me the weather in Bengaluru",
  "What's the capital of France?", // ← no tool needed; watch it NOT call one
];

const STATE_STYLE: Record<string, string> = {
  "input-streaming": "bg-amber-50 text-amber-800 ring-amber-200",
  "input-available": "bg-sky-50 text-sky-800 ring-sky-200",
  "output-available": "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "output-error": "bg-rose-50 text-rose-800 ring-rose-200",
};

export default function ToolsDemo() {
  const { messages, sendMessage, status, error, setMessages } = useChat({
    transport: new DefaultChatTransport({ api: "/api/tools" }),
  });
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {EXAMPLES.map((e, i) => (
          <button
            key={i}
            onClick={() => sendMessage({ text: e })}
            disabled={busy}
            className="rounded-full border border-line px-2.5 py-1 text-[11px] text-inksoft transition hover:border-accent hover:text-accent disabled:opacity-40"
          >
            {e}
          </button>
        ))}
      </div>

      <div className="h-[420px] space-y-3 overflow-y-auto rounded-xl border border-line bg-white p-4">
        {messages.length === 0 && (
          <div className="pt-32 text-center text-[13px] text-inksoft">
            Pick a question above and watch the tool call appear before the answer.
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className="space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-inksoft">
              {m.role}
            </div>

            {m.parts.map((part, i) => {
              /* ── plain text ────────────────────────────────────────────── */
              if (part.type === "text") {
                return (
                  <div
                    key={i}
                    className={`inline-block max-w-full whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed ${
                      m.role === "user"
                        ? "bg-accent text-white"
                        : "bg-[#f4f2ee]"
                    }`}
                  >
                    {part.text}
                  </div>
                );
              }

              /* ── the model's private thinking (gpt-oss streams this) ──── */
              if (part.type === "reasoning" && part.text?.trim()) {
                return (
                  <details
                    key={i}
                    className="rounded-lg bg-[#faf9f6] px-2.5 py-1.5 text-[11.5px] text-inksoft ring-1 ring-line"
                  >
                    <summary className="cursor-pointer select-none">
                      💭 thinking
                    </summary>
                    <div className="mt-1 whitespace-pre-wrap opacity-80">
                      {part.text}
                    </div>
                  </details>
                );
              }

              /* ── tool call ─────────────────────────────────────────────── */
              // `isToolUIPart` is a type guard exported from `ai`.
              if (isToolUIPart(part)) {
                const toolName = part.type.replace("tool-", "");
                return (
                  <div
                    key={i}
                    className="rounded-lg border border-line bg-[#fbfaf7] p-3"
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-accent">
                        🔧 {toolName}()
                      </span>
                      <span
                        className={`rounded px-1.5 py-px font-mono text-[10px] ring-1 ${
                          STATE_STYLE[part.state] ?? "bg-stone-100 ring-stone-200"
                        }`}
                      >
                        {part.state}
                      </span>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <div className="mb-0.5 text-[10px] uppercase tracking-wide text-inksoft">
                          input (what the model chose)
                        </div>
                        <pre className="overflow-x-auto rounded bg-[#1e1e2e] p-2 font-mono text-[11px] text-[#cdd6f4]">
                          {JSON.stringify(part.input ?? {}, null, 2)}
                        </pre>
                      </div>
                      <div>
                        <div className="mb-0.5 text-[10px] uppercase tracking-wide text-inksoft">
                          output (what your code returned)
                        </div>
                        <pre className="overflow-x-auto rounded bg-[#1e1e2e] p-2 font-mono text-[11px] text-[#cdd6f4]">
                          {part.state === "output-available"
                            ? JSON.stringify(part.output, null, 2)
                            : part.state === "output-error"
                              ? part.errorText
                              : "running…"}
                        </pre>
                      </div>
                    </div>
                  </div>
                );
              }

              return null;
            })}
          </div>
        ))}

        {status === "submitted" && (
          <div className="text-[12.5px] text-inksoft">
            <span className="blink">●</span> thinking…
          </div>
        )}
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-800 ring-1 ring-red-200">
            {error.message}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          sendMessage({ text: input });
          setInput("");
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about weather or currency…"
          className="flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-40"
        >
          Send
        </button>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="rounded-lg border border-line px-3 py-2 text-sm text-inksoft hover:border-accent"
          >
            Clear
          </button>
        )}
      </form>
    </div>
  );
}
