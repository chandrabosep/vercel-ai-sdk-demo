"use client";

/** LESSON 06 demo — talks to app/api/object/route.ts */

import { useState } from "react";

const SAMPLE = `Agent: Thanks for calling, how can I help?
Caller: Hi, this is Priya. My order 4471 was supposed to arrive Tuesday and it's still not here. I've got a wedding on Saturday and I need that dress.
Agent: I'm so sorry. I can see it's stuck at the Chennai hub.
Caller: Can you just refund me? I'll buy something else.
Agent: Let me escalate to the courier first and call you back today. If it can't make Friday I'll refund you in full.
Caller: Okay. Please actually call, last time nobody did.`;

type CallNote = {
  summary: string;
  sentiment: "positive" | "neutral" | "negative";
  urgency: number;
  callerName: string | null;
  actionItems: { task: string; owner: "us" | "customer" }[];
  topics: string[];
};

export default function ObjectDemo() {
  const [text, setText] = useState(SAMPLE);
  const [obj, setObj] = useState<CallNote | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [raw, setRaw] = useState(false);

  async function run() {
    setBusy(true);
    setErr(null);
    setObj(null);
    try {
      const res = await fetch("/api/object", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Request failed");
      setObj(data.object);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const sentimentStyle = {
    positive: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    neutral: "bg-stone-100 text-stone-700 ring-stone-200",
    negative: "bg-rose-50 text-rose-800 ring-rose-200",
  };

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-xs font-semibold text-inksoft">
          unstructured input (a call transcript — could be your STT output!)
        </span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          className="mt-1 w-full resize-y rounded-lg border border-line bg-white px-3 py-2 font-mono text-[12px] leading-relaxed outline-none focus:border-accent"
        />
      </label>

      <button
        onClick={run}
        disabled={busy || !text.trim()}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-40"
      >
        {busy ? "Extracting…" : "Extract structured data"}
      </button>

      {err && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">
          {err}
        </div>
      )}

      {obj && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-inksoft">
              result.object — typed &amp; validated
            </span>
            <button
              onClick={() => setRaw((r) => !r)}
              className="text-[11px] text-accent underline"
            >
              {raw ? "show rendered" : "show raw JSON"}
            </button>
          </div>

          {raw ? (
            <pre className="overflow-x-auto rounded-lg bg-[#1e1e2e] p-4 font-mono text-[11.5px] text-[#cdd6f4]">
              {JSON.stringify(obj, null, 2)}
            </pre>
          ) : (
            <div className="space-y-3 rounded-xl border border-line bg-white p-4">
              <p className="text-[14px] leading-relaxed">{obj.summary}</p>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${sentimentStyle[obj.sentiment]}`}
                >
                  {obj.sentiment}
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                  urgency {obj.urgency}/5
                </span>
                {obj.callerName && (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-800 ring-1 ring-indigo-200">
                    👤 {obj.callerName}
                  </span>
                )}
              </div>

              {obj.actionItems.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-inksoft">
                    action items
                  </div>
                  <ul className="space-y-1">
                    {obj.actionItems.map((a, i) => (
                      <li key={i} className="flex items-start gap-2 text-[13px]">
                        <span
                          className={`mt-0.5 shrink-0 rounded px-1.5 py-px text-[10px] uppercase ${
                            a.owner === "us"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {a.owner}
                        </span>
                        <span>{a.task}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 border-t border-line pt-3">
                {obj.topics.map((t) => (
                  <span
                    key={t}
                    className="rounded bg-[#f4f2ee] px-2 py-0.5 text-[11px] text-inksoft"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
