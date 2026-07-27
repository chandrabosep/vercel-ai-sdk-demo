import CodeBlock from "@/components/CodeBlock";
import TtsDemo from "@/components/demos/TtsDemo";
import { Callout, Card, FileTree, LessonHeader, LessonNav, Section, Steps } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const route = await readSource("app/api/tts/route.ts");
  const demo = await readSource("components/demos/TtsDemo.tsx");

  return (
    <div>
      <LessonHeader
        num="04"
        title="Text → Speech (TTS)"
        goal="The mirror image of lesson 03, and easier. Text goes up, mp3 bytes come down. The only new idea is returning binary from a route handler instead of JSON."
      />

      <Section n="1" title="Try it — change the voice">
        <Card>
          <TtsDemo />
        </Card>
      </Section>

      <Section n="2" title="The files involved">
        <FileTree
          files={[
            {
              path: "components/demos/TtsDemo.tsx",
              role: "client",
              note: "Posts JSON, receives a Blob, makes an object URL, plays it.",
            },
            {
              path: "app/api/tts/route.ts",
              role: "server",
              note: "generateSpeech, then returns raw bytes with an audio Content-Type.",
            },
          ]}
        />
      </Section>

      <Section n="3" title="The server">
        <CodeBlock
          code={route}
          file="app/api/tts/route.ts"
          highlight={[40, 41, 42, 43, 44, 45, 52, 53, 54, 55, 56, 57, 58]}
        />

        <Callout kind="key" title="result.audio is a GeneratedFile">
          It gives you three views of the same bytes:
          <ul>
            <li>
              <code>.uint8Array</code> — raw bytes, best for streaming back
            </li>
            <li>
              <code>.base64</code> — a string, best for embedding in JSON
            </li>
            <li>
              <code>.mediaType</code> — e.g. <code>&quot;audio/mpeg&quot;</code>
            </li>
          </ul>
        </Callout>

        <Callout kind="warn" title="not every route returns JSON">
          This route returns <code>new Response(bytes, &#123; headers &#125;)</code>{" "}
          — the response body <em>is</em> the mp3. That is why the client calls{" "}
          <code>res.blob()</code>, not <code>res.json()</code>. Getting this
          backwards produces the confusing{" "}
          <code>Unexpected token in JSON</code> error.
        </Callout>
      </Section>

      <Section n="4" title="The client — three lines that matter">
        <CodeBlock
          code={demo}
          file="components/demos/TtsDemo.tsx"
          highlight={[62, 63, 64, 69]}
          maxHeight="440px"
        />

        <Steps
          items={[
            <>
              <code>await res.blob()</code> — pull the binary body out of the
              response.
            </>,
            <>
              <code>URL.createObjectURL(blob)</code> — mint a temporary{" "}
              <code>blob:</code> URL that points at memory, not the network.
            </>,
            <>
              Set it as <code>&lt;audio src&gt;</code> and call{" "}
              <code>.play()</code>.
            </>,
          ]}
        />

        <Callout kind="warn" title="two real bugs hiding here">
          <ul>
            <li>
              <strong>Memory leak:</strong> object URLs are never garbage
              collected on their own. Call{" "}
              <code>URL.revokeObjectURL(old)</code> when you replace one — see
              the <code>useEffect</code> cleanup in the file above.
            </li>
            <li>
              <strong>Autoplay blocking:</strong> browsers refuse{" "}
              <code>.play()</code> unless it descends from a user gesture. Ours
              works because it runs inside the click handler. Fire it from a{" "}
              <code>useEffect</code> on page load and it silently fails —
              always <code>.catch()</code> it.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section n="5" title="Questions they might ask">
        <Card>
          <div className="space-y-4">
            {[
              [
                "The user has to wait for the whole mp3. Fix it.",
                "Stream it. Instead of buffering the full file, pipe the provider's audio stream straight through the route with `Content-Type: audio/mpeg` and let the <audio> element play as it arrives. Or split the text into sentences and generate them in parallel, queueing playback.",
              ],
              [
                "How would you cache this?",
                "TTS is deterministic for a given (text, voice, speed). Hash those three into a key, store the mp3 in blob storage/CDN, and serve the cached file on repeat. Huge win for fixed phrases like IVR prompts.",
              ],
              [
                "How do you pick a voice per user?",
                "Pass `voice` through from the client but validate against an allowlist server-side — exactly what `VOICES.includes(voice)` does in the route. Never forward raw client input into a provider call.",
              ],
              [
                "What about other providers?",
                "ElevenLabs and Cartesia sound better and support voice cloning. Because of the SDK's abstraction you swap `openai.speech('tts-1')` for `elevenlabs.speech('eleven_v3')` and the rest of the route is unchanged. That's the pitch.",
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

      <LessonNav slug="04-text-to-speech" />
    </div>
  );
}
