import CodeBlock from "@/components/CodeBlock";
import GenerateTextDemo from "@/components/demos/GenerateTextDemo";
import { Callout, Card, FileTree, LessonHeader, LessonNav, Section, Steps } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const route = await readSource("app/api/generate/route.ts");
  const demo = await readSource("components/demos/GenerateTextDemo.tsx");

  return (
    <div>
      <LessonHeader
        num="01"
        title="generateText — the simplest possible call"
        goal="One prompt in, one finished string out. Nothing streams, nothing is fancy. Learn this shape and the other five functions are variations on it."
      />

      <Section n="1" title="Try it">
        <Card>
          <GenerateTextDemo />
        </Card>
      </Section>

      <Section n="2" title="What just happened">
        <Card>
          <Steps
            items={[
              <>
                You clicked the button. The browser ran an ordinary{" "}
                <code>fetch(&quot;/api/generate&quot;)</code> — no AI SDK code in
                the browser at all.
              </>,
              <>
                Next.js routed that to{" "}
                <code>app/api/generate/route.ts</code>, because a{" "}
                <code>route.ts</code> file exports HTTP methods and the folder
                path becomes the URL.
              </>,
              <>
                That file called <code>generateText()</code>, which built the
                right HTTP request for OpenAI, sent it, waited for the whole
                answer, and parsed it.
              </>,
              <>
                You got back <code>result.text</code> plus{" "}
                <code>result.usage</code> (token counts — how you&apos;d bill or
                rate-limit).
              </>,
            ]}
          />
        </Card>
      </Section>

      <Section n="3" title="The files involved">
        <FileTree
          files={[
            {
              path: "components/demos/GenerateTextDemo.tsx",
              role: "client",
              note: "The form. Owns useState, calls fetch. No AI imports.",
            },
            {
              path: "app/api/generate/route.ts",
              role: "server",
              note: "The whole AI part. 6 real lines of code.",
            },
            {
              path: "lib/ai.ts",
              role: "server",
              note: "Where chatModel() comes from — Groq or Gateway.",
            },
          ]}
        />
      </Section>

      <Section n="4" title="The server code — line by line">
        <p className="mb-3 text-[13.5px] leading-relaxed text-inksoft">
          The highlighted lines are the only ones that matter. Everything else
          is JSON plumbing and error handling.
        </p>
        <CodeBlock
          code={route}
          file="app/api/generate/route.ts"
          highlight={[23, 24, 25, 26, 27]}
        />

        <Callout kind="key" title="the three arguments">
          <ul>
            <li>
              <code>model</code> — <em>which</em> brain. A model object from a
              provider, never a bare string.
            </li>
            <li>
              <code>instructions</code> — the persona and the rules. Applies to
              the whole conversation. (Called <code>system</code> in v5 and
              earlier; that name still works.)
            </li>
            <li>
              <code>prompt</code> — the actual question. Use{" "}
              <code>prompt</code> for one-shot; use <code>messages</code> when
              there is a back-and-forth.
            </li>
          </ul>
        </Callout>

        <Callout kind="warn" title="prompt vs messages">
          You pass <strong>either</strong> <code>prompt</code>{" "}
          <strong>or</strong> <code>messages</code>, never both. Passing both
          throws. <code>prompt</code> is sugar for{" "}
          <code>messages: [&#123; role: &quot;user&quot;, content: prompt &#125;]</code>.
        </Callout>
      </Section>

      <Section n="5" title="The client code">
        <CodeBlock
          code={demo}
          file="components/demos/GenerateTextDemo.tsx"
          highlight={[36, 37, 38, 39, 40, 41, 42, 43, 44]}
          maxHeight="420px"
        />
        <Callout kind="tip" title="notice what is missing">
          There is no <code>import ... from &quot;ai&quot;</code> anywhere in
          this file. From the browser&apos;s point of view your AI endpoint is
          just a JSON API. That is the mental separation to keep.
        </Callout>
      </Section>

      <Section n="6" title="When would you use this over streaming?">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 text-[12px] font-bold text-emerald-700">
                generateText is right for
              </div>
              <ul className="note text-[13px] text-inksoft">
                <li>Classification / extraction / tagging</li>
                <li>Short rewrites where waiting 1s is fine</li>
                <li>Background jobs, cron, webhooks</li>
                <li>Anything where you need the full text before acting on it</li>
              </ul>
            </div>
            <div>
              <div className="mb-1 text-[12px] font-bold text-rose-700">
                use streamText instead when
              </div>
              <ul className="note text-[13px] text-inksoft">
                <li>A human is watching a chat window</li>
                <li>The answer is longer than a sentence or two</li>
                <li>You want a &ldquo;stop&rdquo; button to be meaningful</li>
              </ul>
            </div>
          </div>
        </Card>

        <Callout kind="ask" title="&ldquo;why is your app slow?&rdquo;">
          Because <code>generateText</code> waits for the last token before
          returning anything. Time-to-first-word equals time-to-last-word.
          Streaming makes time-to-first-word ~200ms while total time stays the
          same — it doesn&apos;t get faster, it <em>feels</em> faster. That
          distinction earns points.
        </Callout>
      </Section>

      <LessonNav slug="01-generate-text" />
    </div>
  );
}
