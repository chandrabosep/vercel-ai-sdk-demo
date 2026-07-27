import CodeBlock from "@/components/CodeBlock";
import { Callout, Card, LessonHeader, LessonNav, Section } from "@/components/ui";

const SNIPPETS: { title: string; note: string; code: string }[] = [
  {
    title: "Setup",
    note: "Everything you need, once.",
    code: `npm i ai @ai-sdk/react zod            # core + hooks
npm i @ai-sdk/groq                    # optional: free, fast chat + STT

# .env.local  (then RESTART the dev server — env is read at boot)
GROQ_API_KEY=gsk_...                  # free tier: chat + speech-to-text
AI_GATEWAY_API_KEY=vck_...            # one key for every provider; needed for TTS`,
  },
  {
    title: "Two ways to name a model",
    note: "Both are correct. Know that the string form exists.",
    code: `// 1. PLAIN STRING -> Vercel AI Gateway (the SDK's default provider).
//    One key (AI_GATEWAY_API_KEY) reaches every company. No packages.
generateText({ model: "openai/gpt-4o-mini", prompt });
generateSpeech({ model: "openai/tts-1", text, voice: "nova" });
transcribe({ model: "openai/whisper-1", audio });

// 2. MODEL OBJECT -> that company directly. Needs their package + key.
import { groq } from "@ai-sdk/groq";
generateText({ model: groq("openai/gpt-oss-20b"), prompt });
transcribe({ model: groq.transcription("whisper-large-v3-turbo"), audio });
//                    ↑ .transcription(), NOT groq(...). Different model KINDS
//                      need different factories, or you get a chat model and
//                      a very confusing error message.`,
  },
  {
    title: "One-shot text",
    note: "app/api/x/route.ts — waits for the whole answer.",
    code: `import { generateText } from "ai";
import { groq } from "@ai-sdk/groq";

export async function POST(req: Request) {
  const { prompt } = await req.json();
  const { text, usage } = await generateText({
    model: groq("openai/gpt-oss-20b"),
    instructions: "You are concise.",   // was: system
    prompt,
  });
  return Response.json({ text });
}`,
  },
  {
    title: "Streaming chat endpoint",
    note: "The one to memorise. Note: NO await on streamText.",
    code: `import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { groq } from "@ai-sdk/groq";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: groq("openai/gpt-oss-20b"),
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}`,
  },
  {
    title: "Chat UI",
    note: "You own the input state. Render parts[], not content.",
    code: `"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";

export default function Chat() {
  const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const [input, setInput] = useState("");

  return (
    <>
      {messages.map(m => (
        <div key={m.id}>
          {m.parts.map((p, i) =>
            p.type === "text" ? <span key={i}>{p.text}</span> : null
          )}
        </div>
      ))}
      <form onSubmit={e => {
        e.preventDefault();
        sendMessage({ text: input });
        setInput("");
      }}>
        <input value={input} onChange={e => setInput(e.target.value)} />
      </form>
    </>
  );
}`,
  },
  {
    title: "Speech → Text",
    note: "Client sends FormData; server converts to Uint8Array.",
    code: `// ── server: app/api/stt/route.ts
import { transcribe } from "ai";
import { groq } from "@ai-sdk/groq";

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("audio") as File;

  const { text, segments, language } = await transcribe({
    model: groq.transcription("whisper-large-v3-turbo"),
    audio: new Uint8Array(await file.arrayBuffer()),
  });
  return Response.json({ text });
}

// ── client
const fd = new FormData();
fd.append("audio", blob, "rec.webm");
const res = await fetch("/api/stt", { method: "POST", body: fd });
//  ↑ do NOT set Content-Type — the browser adds the boundary`,
  },
  {
    title: "Text → Speech",
    note: "Return the bytes; the client reads res.blob().",
    code: `// ── server: app/api/tts/route.ts
import { generateSpeech } from "ai";
//  no provider import needed — the string routes via the AI Gateway

export async function POST(req: Request) {
  const { text, voice = "alloy" } = await req.json();

  const { audio } = await generateSpeech({
    model: "openai/tts-1",   // string -> via AI Gateway
    text,
    voice,          // alloy echo fable onyx nova shimmer
    speed: 1,
  });

  return new Response(new Uint8Array(audio.uint8Array), {
    headers: { "Content-Type": audio.mediaType ?? "audio/mpeg" },
  });
}

// ── client
const blob = await res.blob();
new Audio(URL.createObjectURL(blob)).play();`,
  },
  {
    title: "Record the microphone",
    note: "Pure Web API. No AI SDK involved.",
    code: `const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const chunks: BlobPart[] = [];

const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
  .find(t => MediaRecorder.isTypeSupported(t));

const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
rec.ondataavailable = e => e.data.size && chunks.push(e.data);
rec.onstop = () => {
  const blob = new Blob(chunks, { type: rec.mimeType });
  stream.getTracks().forEach(t => t.stop());  // ← release the mic!
  upload(blob);
};
rec.start();
// later: rec.stop();`,
  },
  {
    title: "The full voice loop",
    note: "STT → LLM → TTS. This is the whole assistant.",
    code: `const stt = await transcribe({
  model: groq.transcription("whisper-large-v3-turbo"),
  audio: new Uint8Array(await file.arrayBuffer()),
});

const llm = await generateText({
  model: groq("openai/gpt-oss-20b"),
  instructions: "Reply in 1-3 short sentences. No markdown — this is read aloud.",
  messages: [...history, { role: "user", content: stt.text }],
});

const speech = await generateSpeech({
  model: "openai/tts-1",   // string -> via AI Gateway
  text: llm.text,
  voice: "nova",
});

return Response.json({
  transcript: stt.text,
  reply: llm.text,
  audioBase64: speech.audio.base64,
});`,
  },
  {
    title: "Structured JSON",
    note: "Zod schema in, typed object out.",
    code: `import { generateObject } from "ai";
import { z } from "zod";

const { object } = await generateObject({
  model: groq("openai/gpt-oss-20b"),
  schema: z.object({
    sentiment: z.enum(["positive", "neutral", "negative"]),
    urgency: z.number().int().min(1).max(5).describe("1 = low, 5 = critical"),
    owner: z.string().nullable(),   // .nullable() not .optional()
  }),
  prompt: transcript,
});
// object.sentiment is fully typed`,
  },
  {
    title: "Tool calling",
    note: "Do not forget stopWhen.",
    code: `import { streamText, tool, isStepCount } from "ai";
import { z } from "zod";

const result = streamText({
  model: groq("openai/gpt-oss-20b"),
  messages: await convertToModelMessages(messages),
  tools: {
    getWeather: tool({
      description: "Get current weather. Use whenever the user asks about weather.",
      inputSchema: z.object({ city: z.string() }),   // was: parameters
      execute: async ({ city }) => ({ city, celsius: 21 }),
    }),
  },
  stopWhen: isStepCount(5),   // ← without this the model never answers
});

return result.toUIMessageStreamResponse();`,
  },
];

const GOTCHAS: [string, string][] = [
  [
    "Calling generateText from a client component",
    "It won't work and it would leak your key. All AI SDK core calls go in app/api/**/route.ts or a Server Action.",
  ],
  [
    "Forgetting stopWhen with tools",
    "The model calls the tool, the SDK runs it, then everything stops. User sees an empty message. Add stopWhen: isStepCount(5).",
  ],
  [
    "await on streamText",
    "streamText returns immediately, no await. generateText is the awaited one.",
  ],
  [
    "Passing UIMessage[] straight to the model",
    "You must convert: messages: await convertToModelMessages(messages).",
  ],
  [
    "Reading message.content",
    "Gone since v5. Map over message.parts and switch on part.type.",
  ],
  [
    "Using isLoading",
    "Removed. Use status: 'ready' | 'submitted' | 'streaming' | 'error'.",
  ],
  [
    "Setting Content-Type on a FormData fetch",
    "Breaks the multipart boundary. Let the browser set it.",
  ],
  [
    "res.json() on the TTS route",
    "That route returns raw audio bytes. Use res.blob().",
  ],
  [
    "Editing .env.local without restarting",
    "Next.js reads env vars at boot. Restart npm run dev or the key stays undefined.",
  ],
  [
    ".optional() in a Zod schema",
    "Strict JSON mode wants every key present. Use .nullable().",
  ],
  [
    "Free-tier rate limits (this WILL bite you)",
    "Gateway free tier throttles requests hard even with credits left. If calls suddenly fail with GatewayRateLimitError: wait a minute, or set GROQ_API_KEY — Groq's free tier is far more generous.",
  ],
  [
    "groq(...) for transcription",
    "Returns a CHAT model. Use groq.transcription(...). The error you get mentions message formats, not model kinds, so it's genuinely confusing.",
  ],
  [
    "Not releasing the mic",
    "stream.getTracks().forEach(t => t.stop()) — otherwise the recording indicator stays on.",
  ],
  [
    "Markdown in TTS input",
    "The voice reads out 'asterisk asterisk'. Tell the model 'no markdown' in the system prompt.",
  ],
];

const VERSIONS: [string, string, string][] = [
  ["system:", "instructions:", "v7 (system still works)"],
  ["stepCountIs(5)", "isStepCount(5)", "v7"],
  ["maxSteps: 5", "stopWhen: isStepCount(5)", "v5+"],
  ["parameters:", "inputSchema:", "v5+"],
  ["experimental_transcribe", "transcribe", "v7"],
  ["experimental_generateSpeech", "generateSpeech", "v7"],
  ["onFinish", "onEnd", "v7 (onFinish still works)"],
  ["result.fullStream", "result.stream", "v7"],
  ["useChat({ api })", "useChat({ transport: new DefaultChatTransport({ api }) })", "v5+"],
  ["message.content", "message.parts[]", "v5+"],
  ["isLoading", "status", "v5+"],
];

export default function Page() {
  return (
    <div>
      <LessonHeader
        num="09"
        title="Cheat sheet"
        goal="Keep this page open in a second tab during the interview. Every snippet here is copy-paste ready and matches the version installed in this repo."
      />

      <Callout kind="key" title="the 60-second version">
        Provider gives you a <strong>model</strong>. Core gives you a{" "}
        <strong>function</strong> that takes a model.{" "}
        <code>generateText</code> waits, <code>streamText</code> streams,{" "}
        <code>transcribe</code> does speech→text,{" "}
        <code>generateSpeech</code> does text→speech,{" "}
        <code>generateObject</code> returns typed JSON. All of them run on the
        server. <code>useChat</code> runs in the browser and just fetches your
        route.
      </Callout>

      <Section n="1" title="Copy-paste snippets">
        <div className="space-y-6">
          {SNIPPETS.map((s) => (
            <div key={s.title}>
              <div className="mb-1 flex items-baseline gap-2">
                <h3 className="text-[14px] font-bold">{s.title}</h3>
                <span className="text-[11.5px] text-inksoft">{s.note}</span>
              </div>
              <CodeBlock code={s.code} />
            </div>
          ))}
        </div>
      </Section>

      <Section n="2" title="Gotchas — read these twice">
        <Card>
          <div className="space-y-3">
            {GOTCHAS.map(([t, d]) => (
              <div key={t} className="flex gap-3 text-[13px]">
                <span className="shrink-0 font-bold text-rose-600">✕</span>
                <div>
                  <strong>{t}</strong>
                  <div className="text-inksoft">{d}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section n="3" title="If a tutorial looks different, it's an older version">
        <p className="mb-3 text-[13.5px] leading-relaxed text-inksoft">
          This repo runs AI SDK v7. Most blog posts and YouTube videos are v3–v5.
          When something doesn&apos;t compile, check this table first — it&apos;s
          almost always a rename, not a real problem.
        </p>
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="border-b border-line text-left text-inksoft">
                  <th className="pb-2 pr-4 font-semibold">You&apos;ll see</th>
                  <th className="pb-2 pr-4 font-semibold">Write instead</th>
                  <th className="pb-2 font-semibold">Since</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[11.5px]">
                {VERSIONS.map(([a, b, v]) => (
                  <tr key={a} className="border-b border-line/60">
                    <td className="py-1.5 pr-4 text-rose-700">{a}</td>
                    <td className="py-1.5 pr-4 text-emerald-700">{b}</td>
                    <td className="py-1.5 text-inksoft">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Callout kind="tip" title="how to check the version live">
          Every AI SDK package ships its own docs inside{" "}
          <code>node_modules/ai/docs/</code>. If you&apos;re stuck in the
          interview, open that folder — it is guaranteed to match the installed
          version, unlike anything you&apos;ll find on Google.
        </Callout>
      </Section>

      <Section n="4" title="Things to say out loud while you type">
        <Card>
          <div className="space-y-3 text-[13px] leading-relaxed">
            {[
              ["Putting the AI call in a route handler", "“This goes server-side so the API key never reaches the browser.”"],
              ["Choosing streamText over generateText", "“A human is waiting, so I want first-token latency, not total latency.”"],
              ["Calling convertToModelMessages", "“UI messages have parts; the provider wants role/content. This bridges them.”"],
              ["Adding stopWhen", "“Otherwise the model calls the tool and stops before writing the answer.”"],
              ["Writing the TTS system prompt", "“No markdown — this gets read aloud, and asterisks sound terrible.”"],
              ["Picking a model ID", "“I'd start with the cheap fast one and only move up if quality demands it.”"],
              ["When you get stuck", "“Let me check the types — the SDK is well typed, so hovering usually tells me the answer.”"],
            ].map(([when, say]) => (
              <div key={when}>
                <div className="text-[11.5px] uppercase tracking-wide text-inksoft">
                  {when}
                </div>
                <div className="mt-0.5">{say}</div>
              </div>
            ))}
          </div>
        </Card>

        <Callout kind="ask" title="if you genuinely don't know something">
          &ldquo;I haven&apos;t used that specific API, but based on the pattern
          the SDK uses elsewhere I&apos;d expect it to look like X — let me check
          the types.&rdquo; Then actually check. Reasoning out loud from a
          pattern beats silence, and beats guessing confidently.
        </Callout>
      </Section>

      <LessonNav slug="09-cheatsheet" />
    </div>
  );
}
