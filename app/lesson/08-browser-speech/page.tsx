import CodeBlock from "@/components/CodeBlock";
import BrowserSpeechDemo from "@/components/demos/BrowserSpeechDemo";
import { Callout, Card, LessonHeader, LessonNav, Section } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const demo = await readSource("components/demos/BrowserSpeechDemo.tsx");

  return (
    <div>
      <LessonHeader
        num="08"
        title="Browser speech — no API key, no server"
        goal="Every browser ships free STT and TTS. Worse quality, zero cost, instant. Know when to reach for it — and have it as your backup if the interview's API key doesn't work."
      />

      <div className="mb-8 rounded-xl bg-emerald-50 p-4 text-[13.5px] text-emerald-900 ring-1 ring-emerald-200">
        ✅ <strong>This page works without any API key.</strong> If everything
        else is failing at 9am, you can still demo speech.
      </div>

      <Section n="1" title="Try both halves">
        <BrowserSpeechDemo />
      </Section>

      <Section n="2" title="When to use which">
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="pb-2 pr-4 font-semibold"></th>
                  <th className="pb-2 pr-4 font-semibold text-accent">
                    AI SDK (lessons 03/04)
                  </th>
                  <th className="pb-2 font-semibold text-emerald-700">
                    Web Speech API
                  </th>
                </tr>
              </thead>
              <tbody className="text-inksoft">
                {[
                  ["Cost", "per minute / per character", "free"],
                  ["Accuracy", "high, handles accents + noise", "mediocre, degrades fast"],
                  ["Languages", "~100", "depends on the browser"],
                  ["Browser support", "all — it's just fetch", "STT: Chrome/Edge/Safari only"],
                  ["Latency", "network round trip", "near instant, interim results"],
                  ["Privacy", "goes to your provider", "goes to the browser vendor"],
                  ["Voice quality (TTS)", "natural", "noticeably robotic"],
                  ["Runs offline", "no", "TTS yes, STT usually no"],
                ].map(([k, a, b]) => (
                  <tr key={k} className="border-b border-line/60">
                    <td className="py-1.5 pr-4 font-semibold text-ink">{k}</td>
                    <td className="py-1.5 pr-4">{a}</td>
                    <td className="py-1.5">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Callout kind="ask" title="&ldquo;why not just use the browser API?&rdquo;">
          &ldquo;For a prototype or a nice-to-have dictation button, I would —
          it&apos;s free and instant. But it&apos;s Chrome-only for STT, the
          accuracy drops sharply with accents and background noise, and I
          can&apos;t control the model. For anything a customer depends on I&apos;d
          use Whisper through the AI SDK, and keep the browser API as a
          progressive-enhancement fallback.&rdquo;
        </Callout>
      </Section>

      <Section n="3" title="A genuinely good hybrid">
        <Card>
          <p className="text-[13.5px] leading-relaxed text-inksoft">
            Run both at once. Show <code>SpeechRecognition</code>&apos;s interim
            results live while the user talks — so the UI feels instant — then
            send the recorded blob to Whisper and <strong>replace</strong> the
            text with the accurate transcript when it returns.
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-inksoft">
            Perceived latency of the free API, accuracy of the paid one. If you
            propose this unprompted in the interview, it lands.
          </p>
        </Card>
      </Section>

      <Section n="4" title="The code">
        <CodeBlock
          code={demo}
          file="components/demos/BrowserSpeechDemo.tsx"
          highlight={[60, 61, 62, 63, 68, 69, 70, 71, 72, 73, 74, 75, 76, 122, 123, 124, 125, 126]}
          maxHeight="560px"
        />
        <Callout kind="warn" title="two quirks worth knowing">
          <ul>
            <li>
              <code>webkitSpeechRecognition</code> — Chrome and Safari still only
              expose the prefixed name. Always check both.
            </li>
            <li>
              <code>speechSynthesis.getVoices()</code> returns an empty array on
              first call in Chrome. You have to wait for the{" "}
              <code>voiceschanged</code> event. Catches everyone once.
            </li>
          </ul>
        </Callout>
      </Section>

      <LessonNav slug="08-browser-speech" />
    </div>
  );
}
