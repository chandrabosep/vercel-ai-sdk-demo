import Link from "next/link";
import { LESSONS, TAG_STYLE, hrefFor } from "@/lib/lessons";
import { activeSetup, hasApiKey } from "@/lib/ai";
import { Callout, Card, FileTree, Section, Steps } from "@/components/ui";
import CodeBlock from "@/components/CodeBlock";
import { readSource } from "@/lib/source";

export default async function Home() {
  const keyPresent = hasApiKey();
  const setup = activeSetup();
  const aiConfig = await readSource("lib/ai.ts");

  return (
    <div>
      <header className="mb-8">
        <div className="font-mono text-xs text-accent">LESSON 00</div>
        <h1 className="mt-1 text-4xl font-bold tracking-tight">
          The Vercel AI SDK in one morning
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-inksoft">
          Every page has a <strong>working demo</strong> and{" "}
          <strong>the exact code that makes it work</strong>, read live off
          disk. Click through 00 → 09 in order. Lessons 03, 04 and 05 are the
          speech ones — do those properly.
        </p>
      </header>

      {/* ── setup ───────────────────────────────────────────────────────── */}
      {!keyPresent ? (
        <div className="mb-8 rounded-xl bg-amber-50 p-5 ring-1 ring-amber-200">
          <div className="text-sm font-bold text-amber-900">
            ⚠️ No API key yet — do this first (30 seconds)
          </div>
          <ol className="mt-2 space-y-1 text-[13.5px] text-amber-900">
            <li>
              1. Copy{" "}
              <code className="rounded bg-amber-100 px-1">.env.example</code> to{" "}
              <code className="rounded bg-amber-100 px-1">.env.local</code>
            </li>
            <li>
              2. Paste a key:{" "}
              <code className="rounded bg-amber-100 px-1">GROQ_API_KEY=gsk_...</code>{" "}
              (free) and/or{" "}
              <code className="rounded bg-amber-100 px-1">
                AI_GATEWAY_API_KEY=vck_...
              </code>{" "}
              (needed for text-to-speech)
            </li>
            <li>
              3. Restart{" "}
              <code className="rounded bg-amber-100 px-1">npm run dev</code> —
              env vars are only read at boot
            </li>
          </ol>
          <p className="mt-2 text-[12.5px] text-amber-800">
            No key? <strong>Lesson 08</strong> works without one, and every code
            walkthrough is still readable.
          </p>
        </div>
      ) : (
        <div className="mb-8 rounded-xl bg-emerald-50 p-4 text-[13.5px] text-emerald-900 ring-1 ring-emerald-200">
          ✅ <strong>Keys loaded.</strong> Running{" "}
          <code className="rounded bg-emerald-100 px-1">{setup.chat}</code> for
          chat,{" "}
          <code className="rounded bg-emerald-100 px-1">{setup.stt}</code> for
          speech-to-text and{" "}
          <code className="rounded bg-emerald-100 px-1">{setup.tts}</code> for
          text-to-speech. Start with lesson 01.
        </div>
      )}

      {/* ── the mental model ────────────────────────────────────────────── */}
      <Section n="A" title="The whole SDK is 3 packages and 6 functions">
        <Card>
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              {
                pkg: "ai",
                what: "The core. Provider-agnostic functions you call on the SERVER.",
                items: [
                  "generateText",
                  "streamText",
                  "generateObject",
                  "transcribe",
                  "generateSpeech",
                  "tool",
                ],
              },
              {
                pkg: "a provider (or a string)",
                what: "Names WHICH model. A string like 'openai/tts-1' goes via the Vercel AI Gateway; a package like @ai-sdk/groq talks to one company directly.",
                items: [
                  "\"openai/tts-1\"  (Gateway)",
                  "groq('openai/gpt-oss-20b')",
                  "groq.transcription('whisper-large-v3-turbo')",
                ],
              },
              {
                pkg: "@ai-sdk/react",
                what: "The UI hooks. Run in the BROWSER. They just fetch your own routes.",
                items: ["useChat", "useCompletion", "useObject"],
              },
            ].map((c) => (
              <div key={c.pkg}>
                <code className="text-[12.5px] font-bold text-accent">
                  {c.pkg}
                </code>
                <p className="mt-1 text-[12.5px] leading-snug text-inksoft">
                  {c.what}
                </p>
                <ul className="mt-2 space-y-0.5">
                  {c.items.map((i) => (
                    <li key={i} className="font-mono text-[11px] text-ink">
                      · {i}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        <Callout kind="key" title="the sentence to say in the interview">
          &ldquo;The AI SDK gives me one API across providers. My route handler
          calls <code>generateText</code> or <code>streamText</code> with a model
          object; if we switch from OpenAI to Anthropic I change one import and
          one line, not the whole app.&rdquo;
        </Callout>
      </Section>

      {/* ── request flow ────────────────────────────────────────────────── */}
      <Section n="B" title="How one request actually flows">
        <Card>
          <pre className="overflow-x-auto text-[11.5px] leading-relaxed text-inksoft">
            {`  BROWSER  (client component, "use client")
     │   fetch("/api/chat")   ← plain fetch, or the useChat hook
     ▼
  SERVER   (app/api/chat/route.ts — a Next.js Route Handler)
     │   streamText({ model: chatModel(), messages })
     ▼
  PROVIDER (Groq, or the Vercel AI Gateway)
           ← your API key is used HERE, and only here
     │
     ▼   tokens stream back down the same path`}
          </pre>
          <div className="mt-4">
            <Steps
              items={[
                <>
                  The browser <strong>never</strong> sees your API key. It only
                  talks to <code>/api/*</code> on your own domain.
                </>,
                <>
                  That is why every AI SDK call lives in a{" "}
                  <code>route.ts</code> or a Server Action — never in a{" "}
                  <code>&quot;use client&quot;</code> file.
                </>,
                <>
                  If someone asks you to call <code>generateText</code> from a
                  component, that is the bug. Say so out loud — interviewers
                  plant it.
                </>,
              ]}
            />
          </div>
        </Card>
      </Section>

      {/* ── folder map ──────────────────────────────────────────────────── */}
      <Section n="C" title="Where everything lives in this repo">
        <FileTree
          files={[
            {
              path: "lib/ai.ts",
              role: "server",
              note: "Which provider + which models. Read this FIRST — everything else imports it.",
            },
            {
              path: "app/api/generate/route.ts",
              role: "server",
              note: "Lesson 01 — generateText",
            },
            {
              path: "app/api/chat/route.ts",
              role: "server",
              note: "Lesson 02 — streamText, the endpoint useChat talks to",
            },
            {
              path: "app/api/stt/route.ts",
              role: "server",
              note: "Lesson 03 — transcribe (speech → text)",
            },
            {
              path: "app/api/tts/route.ts",
              role: "server",
              note: "Lesson 04 — generateSpeech (text → speech)",
            },
            {
              path: "app/api/voice/route.ts",
              role: "server",
              note: "Lesson 05 — all three chained into an assistant",
            },
            {
              path: "app/api/object/route.ts",
              role: "server",
              note: "Lesson 06 — generateObject + Zod",
            },
            {
              path: "app/api/tools/route.ts",
              role: "server",
              note: "Lesson 07 — tool calling",
            },
            {
              path: "components/demos/*.tsx",
              role: "client",
              note: "The UI for each lesson. Plain fetch + hooks.",
            },
            {
              path: "components/useRecorder.ts",
              role: "client",
              note: "Mic recording. Pure Web APIs, zero AI SDK.",
            },
            {
              path: "app/lesson/*/page.tsx",
              role: "shared",
              note: "The explanation pages you are reading right now.",
            },
          ]}
        />
        <Callout kind="tip" title="the rule that decides which folder">
          Anything that touches <code>process.env</code> or imports from{" "}
          <code>ai</code> goes in <code>app/api/**/route.ts</code>. Anything with{" "}
          <code>useState</code> goes in a{" "}
          <code>&quot;use client&quot;</code> component. That one split is 90% of
          &ldquo;full stack AI&rdquo;.
        </Callout>
      </Section>

      {/* ── the config file ─────────────────────────────────────────────── */}
      <Section n="D" title="The one config file — read it now">
        <p className="mb-3 text-[13.5px] leading-relaxed text-inksoft">
          Every route in this app imports from here. Understand this file and
          the rest is repetition.
        </p>
        <CodeBlock
          code={aiConfig}
          file="lib/ai.ts"
          highlight={[29, 30, 31, 37, 39, 41]}
          maxHeight="460px"
        />
      </Section>

      {/* ── lesson index ────────────────────────────────────────────────── */}
      <Section n="E" title="Your morning, in order">
        <div className="grid gap-2 sm:grid-cols-2">
          {LESSONS.slice(1).map((l) => (
            <Link
              key={l.num}
              href={hrefFor(l)}
              className="rounded-xl border border-line bg-panel p-4 transition hover:border-accent"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-inksoft">
                  {l.num}
                </span>
                <span className="text-[14px] font-bold">{l.title}</span>
                <span
                  className={`ml-auto rounded px-1.5 py-px text-[10px] font-medium uppercase ring-1 ${TAG_STYLE[l.tag]}`}
                >
                  {l.tag}
                </span>
              </div>
              <p className="mt-1 text-[12.5px] leading-snug text-inksoft">
                {l.blurb}
              </p>
            </Link>
          ))}
        </div>

        <Callout kind="ask" title="short on time?">
          Do <strong>02 (streaming chat)</strong>,{" "}
          <strong>05 (voice assistant)</strong> and{" "}
          <strong>09 (cheat sheet)</strong>. That is enough to build a working
          STT/TTS app live and talk about it credibly.
        </Callout>
      </Section>
    </div>
  );
}
