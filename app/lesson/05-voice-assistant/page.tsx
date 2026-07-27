import CodeBlock from "@/components/CodeBlock";
import VoiceAssistantDemo from "@/components/demos/VoiceAssistantDemo";
import { Callout, Card, FileTree, LessonHeader, LessonNav, Section, Steps } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const route = await readSource("app/api/voice/route.ts");
  const demo = await readSource("components/demos/VoiceAssistantDemo.tsx");

  return (
    <div>
      <LessonHeader
        num="05"
        title="The voice assistant — STT → LLM → TTS"
        goal="If the interview is about speech, this is the thing you will be asked to build. It is literally lesson 03 + lesson 01 + lesson 04, chained. Read this one twice."
      />

      <div className="mb-8 rounded-xl bg-violet-50 p-5 ring-1 ring-violet-200">
        <div className="text-sm font-bold text-violet-900">
          🎯 If you only have 20 minutes, spend them here
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-violet-900">
          Three <code className="rounded bg-violet-100 px-1">await</code> calls
          in a row is the entire architecture. Everything else — history,
          timings, error states — is normal web development you already know.
          Practise saying the three-step pipeline out loud before you walk in.
        </p>
      </div>

      <Section n="1" title="Try it — have a real conversation">
        <VoiceAssistantDemo />
        <Callout kind="tip">
          Ask a follow-up that only makes sense with context — &ldquo;what did I
          just ask you?&rdquo; It works because the client sends the whole
          history back each turn. That is the bit people forget.
        </Callout>
      </Section>

      <Section n="2" title="The architecture, in one picture">
        <Card>
          <pre className="overflow-x-auto text-[11.5px] leading-relaxed text-inksoft">
            {`   🎙 user speaks
        │  Blob (webm)  +  history[]
        ▼
   ┌────────────────────── ONE POST /api/voice ──────────────────────┐
   │                                                                 │
   │   1. transcribe()      audio  →  "what's the weather like?"     │
   │           │                                                     │
   │           ▼                                                     │
   │   2. generateText()    text   →  "It's sunny and mild today."   │
   │      (+ history so it remembers)                                │
   │           │                                                     │
   │           ▼                                                     │
   │   3. generateSpeech()  text   →  mp3 bytes                      │
   │                                                                 │
   └─────────────────────────────────────────────────────────────────┘
        │  { transcript, reply, audioBase64, history, timings }
        ▼
   🔊 browser plays it and stores the new history`}
          </pre>
        </Card>
      </Section>

      <Section n="3" title="The files involved">
        <FileTree
          files={[
            {
              path: "components/useRecorder.ts",
              role: "client",
              note: "Same recorder as lesson 03 — reused, not rewritten.",
            },
            {
              path: "components/demos/VoiceAssistantDemo.tsx",
              role: "client",
              note: "Holds the conversation history, posts each turn, plays the reply.",
            },
            {
              path: "app/api/voice/route.ts",
              role: "server",
              note: "The three chained AI calls. ~40 real lines.",
            },
          ]}
        />
      </Section>

      <Section n="4" title="The server — the three calls">
        <CodeBlock
          code={route}
          file="app/api/voice/route.ts"
          highlight={[68, 69, 70, 71, 83, 84, 85, 86, 87, 92, 93, 94, 95]}
          maxHeight="620px"
        />

        <Steps
          items={[
            <>
              <strong>Step 1 — <code>transcribe()</code>.</strong> Mic bytes in,
              a string out. Identical to lesson 03.
            </>,
            <>
              <strong>Step 2 — <code>generateText()</code>.</strong> We append
              the fresh transcript to the history array and send the whole
              thing, so the model has context.
            </>,
            <>
              <strong>Step 3 — <code>generateSpeech()</code>.</strong> The
              reply string becomes audio. Note the system prompt tells it to
              keep replies short and markdown-free — bullet points sound
              terrible read aloud.
            </>,
            <>
              We return the <strong>updated history</strong> so the client can
              just adopt it wholesale. No merging logic on the client.
            </>,
          ]}
        />

        <Callout kind="key" title="the system prompt is doing real work">
          &ldquo;No markdown, 1-3 sentences, spell out numbers.&rdquo; Without
          it the model returns bulleted lists and the TTS reads out
          &ldquo;asterisk asterisk&rdquo;. Mentioning that you have to prompt
          <em> differently</em> for voice is a genuinely senior observation.
        </Callout>

        <Callout kind="warn" title="who owns the conversation?">
          The server is stateless — it just transforms{" "}
          <code>history + audio → new history</code>. The <em>client</em> holds
          the state. If they ask about multi-device or refresh-persistence, the
          answer is: move <code>history</code> into a database keyed by
          conversation id, and pass the id instead of the array.
        </Callout>
      </Section>

      <Section n="5" title="The client">
        <CodeBlock
          code={demo}
          file="components/demos/VoiceAssistantDemo.tsx"
          highlight={[47, 48, 49, 50, 51, 52, 53, 60, 61, 66, 67, 68, 69, 70, 71]}
          maxHeight="520px"
        />
      </Section>

      <Section n="6" title="Making it feel fast — the follow-up question">
        <Card>
          <p className="mb-3 text-[13.5px] leading-relaxed text-inksoft">
            Look at the waterfall in the demo. The user hears nothing until all
            three steps finish. Here is the ladder of improvements, cheapest
            first:
          </p>
          <div className="space-y-3">
            {[
              [
                "1. Show the transcript immediately",
                "Split into two requests: POST the audio, render the transcript the moment it returns, then fetch the reply. The user sees progress in ~800ms instead of ~4s. Cheapest possible win — mention this first.",
              ],
              [
                "2. Stream the LLM step",
                "Swap `generateText` for `streamText` and render the reply word by word while it generates. Text appears at ~300ms.",
              ],
              [
                "3. Sentence-level TTS",
                "As the LLM streams, cut at sentence boundaries and start generating speech for sentence 1 while sentence 2 is still being written. Queue the audio clips. Audio starts before the text is even finished.",
              ],
              [
                "4. Go realtime",
                "Skip the three-hop pipeline entirely and use a speech-to-speech model over WebSocket / WebRTC. Sub-second, interruptible, natural. Much more complex — the right answer to 'how would you productionise this', not 'build it now'.",
              ],
            ].map(([t, d]) => (
              <div key={t} className="rounded-lg border border-line bg-[#fbfaf7] p-3">
                <div className="text-[13px] font-bold">{t}</div>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-inksoft">
                  {d}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Callout kind="ask" title="how to answer it">
          Don&apos;t jump to &ldquo;realtime API&rdquo;. Say: &ldquo;First
          I&apos;d show the transcript as soon as STT returns — that&apos;s a
          one-line split and it removes most of the perceived wait. Then stream
          the LLM. Then, if we still need it, sentence-chunked TTS.&rdquo;
          Cheapest fix first is what senior engineers do.
        </Callout>
      </Section>

      <Section n="7" title="Things that will actually break in the interview">
        <Card>
          <div className="space-y-3 text-[13px]">
            {[
              ["Empty transcript", "Silence or a 0-byte blob. Guard before you call the LLM — the route sends `(silence)` rather than an empty string, so the model can respond sensibly."],
              ["Safari records mp4, not webm", "`MediaRecorder.isTypeSupported` picks the format. If you hardcode webm, your demo dies on their Mac."],
              ["Autoplay blocked", "`.play()` must trace back to a user gesture. Ours does (it follows the click). Always `.catch(() => {})` it so a rejection doesn't kill the request."],
              ["Serverless timeout", "Three sequential AI calls can exceed the default limit. That's what `export const maxDuration = 90` is for."],
              ["Mic never released", "Call `stream.getTracks().forEach(t => t.stop())`, or the recording indicator stays on and looks broken."],
            ].map(([t, d]) => (
              <div key={t} className="flex gap-3">
                <span className="shrink-0 font-semibold text-rose-700">✕</span>
                <span>
                  <strong>{t}</strong>
                  <span className="text-inksoft"> — {d}</span>
                </span>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <LessonNav slug="05-voice-assistant" />
    </div>
  );
}
