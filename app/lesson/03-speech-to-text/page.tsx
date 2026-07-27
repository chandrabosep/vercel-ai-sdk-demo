import CodeBlock from "@/components/CodeBlock";
import SttDemo from "@/components/demos/SttDemo";
import { Callout, Card, FileTree, LessonHeader, LessonNav, Section, Steps } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const route = await readSource("app/api/stt/route.ts");
  const recorder = await readSource("components/useRecorder.ts");
  const demo = await readSource("components/demos/SttDemo.tsx");

  return (
    <div>
      <LessonHeader
        num="03"
        title="Speech → Text (STT)"
        goal="Record the microphone in the browser, ship the bytes to your server, get a transcript back. The AI part is one function call; the fiddly part is the browser."
      />

      <Section n="1" title="Try it — say a sentence">
        <Card>
          <SttDemo />
        </Card>
        <Callout kind="warn" title="if the mic button does nothing">
          Browsers only grant microphone access on <code>https://</code> or{" "}
          <code>localhost</code>. <code>npm run dev</code> is localhost, so
          you&apos;re fine — but check the address bar for a blocked-mic icon if
          you clicked &ldquo;Block&rdquo; earlier.
        </Callout>
      </Section>

      <Section n="2" title="The pipeline">
        <Card>
          <pre className="overflow-x-auto text-[11.5px] leading-relaxed text-inksoft">
            {`BROWSER                                      SERVER
──────────────────────────────────────────   ─────────────────────────
getUserMedia({ audio: true })   ← permission
      ▼
new MediaRecorder(stream)
      ▼  ondataavailable → chunks[]
new Blob(chunks)
      ▼
FormData().append("audio", blob)
      ▼
fetch("/api/stt", { body: formData })  ────▶  await req.formData()
                                                    ▼
                                              new Uint8Array(...)
                                                    ▼
                                              transcribe({ model, audio })
                                                    ▼
      { text: "..." }              ◀────────  Response.json(...)`}
          </pre>
        </Card>
        <Steps
          items={[
            <>
              <strong>Everything above the fetch is plain Web API.</strong> No
              AI SDK. It lives in <code>components/useRecorder.ts</code>.
            </>,
            <>
              <strong>Everything below is one AI SDK call.</strong>{" "}
              <code>transcribe()</code> in{" "}
              <code>app/api/stt/route.ts</code>.
            </>,
            <>
              Being able to name which half is broken when something fails is
              most of the debugging skill here.
            </>,
          ]}
        />
      </Section>

      <Section n="3" title="The files involved">
        <FileTree
          files={[
            {
              path: "components/useRecorder.ts",
              role: "client",
              note: "Mic permission, MediaRecorder, chunks → Blob. Zero AI SDK.",
            },
            {
              path: "components/demos/SttDemo.tsx",
              role: "client",
              note: "Builds the FormData and posts it.",
            },
            {
              path: "app/api/stt/route.ts",
              role: "server",
              note: "req.formData() → Uint8Array → transcribe().",
            },
          ]}
        />
      </Section>

      <Section n="4" title="The server — where the AI actually happens">
        <CodeBlock
          code={route}
          file="app/api/stt/route.ts"
          highlight={[39, 40, 41, 42]}
        />

        <Callout kind="key" title="the model factory is different">
          For chat you write <code>groq(&quot;openai/gpt-oss-20b&quot;)</code>.
          For transcription you write{" "}
          <code>groq.transcription(&quot;whisper-large-v3-turbo&quot;)</code>. Same
          shape with any provider: <code>openai.speech(&quot;tts-1&quot;)</code> for
          TTS. Different model <em>kinds</em> need different factories.
          <div className="mt-2">
            I hit this exact bug while building this app: calling{" "}
            <code>groq(&quot;whisper-large-v3-turbo&quot;)</code> returns a{" "}
            <strong>chat</strong> model, and the error you get back talks about
            message formats, not about the model kind. If a speech call fails
            with a weird chat error, check the factory first.
          </div>
        </Callout>

        <Callout kind="warn" title="version naming">
          If a tutorial shows{" "}
          <code>experimental_transcribe</code>, it&apos;s AI SDK v5 or v6. It
          graduated to plain <code>transcribe</code> in v7. Arguments are
          identical, so the tutorial is still correct otherwise.
        </Callout>
      </Section>

      <Section n="5" title="Why FormData and not JSON">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 text-[12px] font-bold text-emerald-700">
                FormData (what we do)
              </div>
              <ul className="note text-[13px] text-inksoft">
                <li>Sends raw binary — no size penalty</li>
                <li>
                  <code>await req.formData()</code> is built into Next.js
                </li>
                <li>Standard for file uploads generally</li>
              </ul>
            </div>
            <div>
              <div className="mb-1 text-[12px] font-bold text-amber-700">
                base64 in JSON (the alternative)
              </div>
              <ul className="note text-[13px] text-inksoft">
                <li>~33% larger payload</li>
                <li>Encode/decode cost on both ends</li>
                <li>
                  But: lets you send text + audio together — that&apos;s why
                  lesson 05 uses it for the <em>response</em>
                </li>
              </ul>
            </div>
          </div>
        </Card>

        <Callout kind="warn" title="never set Content-Type on a FormData fetch">
          The browser must generate the multipart boundary itself. If you write{" "}
          <code>
            headers: &#123; &quot;Content-Type&quot;: &quot;multipart/form-data&quot; &#125;
          </code>{" "}
          the boundary is missing and the server can&apos;t parse the body. Very
          common, very annoying bug.
        </Callout>
      </Section>

      <Section n="6" title="The recorder — read this once, reuse forever">
        <CodeBlock
          code={recorder}
          file="components/useRecorder.ts"
          highlight={[56, 57, 58, 59, 60, 61, 62, 82, 83, 84, 87, 88, 89, 90, 91, 92]}
          maxHeight="520px"
        />
        <Callout kind="tip" title="the two lines people forget">
          <ul>
            <li>
              <code>stream.getTracks().forEach(t =&gt; t.stop())</code> — without
              this the browser&apos;s red recording dot never goes away.
            </li>
            <li>
              <code>MediaRecorder.isTypeSupported(...)</code> — Safari
              doesn&apos;t do webm. Picking the format defensively means your
              demo works on the interviewer&apos;s Mac too.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section n="7" title="The client glue">
        <CodeBlock
          code={demo}
          file="components/demos/SttDemo.tsx"
          highlight={[28, 29, 30, 31, 34, 35, 36]}
          maxHeight="420px"
        />
      </Section>

      <Section n="8" title="Questions they might ask">
        <Card>
          <div className="space-y-4">
            {[
              [
                "How would you handle a 45-minute recording?",
                "Don't upload it in one request. Chunk it client-side, upload to object storage (S3/blob), then transcribe from a URL — `transcribe` accepts `audio: new URL(...)`. Also raise `maxDuration` or move to a background job, because serverless functions time out.",
              ],
              [
                "How do you get word-level timestamps for captions?",
                "`result.segments` gives you start/end times. For finer granularity pass `providerOptions: { openai: { timestampGranularities: ['word'] } }`.",
              ],
              [
                "Can you transcribe live, as they speak?",
                "Yes — `experimental_streamTranscribe` takes a ReadableStream of raw audio and emits transcript deltas. That's the realtime path. Batch (what we built) is simpler and enough for most apps.",
              ],
              [
                "What if the user says nothing?",
                "Whisper returns an empty or hallucinated string. Guard it: check `text.trim().length` and check the blob size before you even upload.",
              ],
            ].map(([q, a]) => (
              <div key={q}>
                <div className="text-[13px] font-semibold">🎤 {q}</div>
                <p className="mt-1 text-[13px] leading-relaxed text-inksoft">
                  {a}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <LessonNav slug="03-speech-to-text" />
    </div>
  );
}
