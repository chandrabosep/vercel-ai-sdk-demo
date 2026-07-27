import CodeBlock from "@/components/CodeBlock";
import ToolsDemo from "@/components/demos/ToolsDemo";
import { Callout, Card, FileTree, LessonHeader, LessonNav, Section, Steps } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const route = await readSource("app/api/tools/route.ts");
  const demo = await readSource("components/demos/ToolsDemo.tsx");

  return (
    <div>
      <LessonHeader
        num="07"
        title="Tool calling — let the model run your code"
        goal="A model can't check the weather or read your database. Tools fix that. The SDK runs the whole call-execute-answer loop for you — as long as you remember one line."
      />

      <Section n="1" title="Try it — watch the tool part appear">
        <ToolsDemo />
        <Callout kind="tip">
          Try the last preset (&ldquo;capital of France&rdquo;). No tool fires —
          the model decided it didn&apos;t need one. Tools are offered, not
          forced. That is worth understanding before you&apos;re asked.
        </Callout>
      </Section>

      <Section n="2" title="The loop">
        <Card>
          <Steps
            items={[
              <>
                You send the prompt <strong>plus</strong> a list of tools — each
                with a name, a description, and an <code>inputSchema</code>.
              </>,
              <>
                The model replies with a <em>tool call</em>:{" "}
                <code>getWeather(&#123; city: &quot;Tokyo&quot; &#125;)</code>.
                It has not answered the user yet.
              </>,
              <>
                The SDK validates those arguments against your Zod schema, then
                runs your <code>execute()</code> function.
              </>,
              <>
                The return value is appended to the conversation as a{" "}
                <em>tool result</em>.
              </>,
              <>
                The model runs again — now with the data — and writes the actual
                sentence for the user.
              </>,
            ]}
          />
        </Card>

        <Callout kind="warn" title="THE line everyone forgets">
          Steps 4 and 5 only happen if you allow more than one step:
          <CodeBlock code={`stopWhen: isStepCount(5)   // v7`} />
          Leave it out and the model calls the tool, the SDK runs it, and then
          everything stops — the user sees an empty message. This is the single
          most common tool-calling bug, and a very likely planted trap.
          <div className="mt-2">
            Older spellings you&apos;ll see in tutorials:{" "}
            <code>stopWhen: stepCountIs(5)</code> (v5/v6) and{" "}
            <code>maxSteps: 5</code> (v4 and earlier).
          </div>
        </Callout>
      </Section>

      <Section n="3" title="The files involved">
        <FileTree
          files={[
            {
              path: "app/api/tools/route.ts",
              role: "server",
              note: "Tool definitions + streamText + stopWhen.",
            },
            {
              path: "components/demos/ToolsDemo.tsx",
              role: "client",
              note: "Renders tool parts as well as text parts.",
            },
          ]}
        />
      </Section>

      <Section n="4" title="The server">
        <CodeBlock
          code={route}
          file="app/api/tools/route.ts"
          highlight={[57, 61, 62, 63, 68, 69, 70, 73, 74, 75, 76, 77, 78, 79, 80, 81, 111]}
          maxHeight="640px"
        />

        <Callout kind="key" title="the description is prompt engineering">
          The model picks a tool by reading its description. &ldquo;Get the
          weather&rdquo; is weak. &ldquo;Get the current weather for a city. Use
          whenever the user asks about weather, temperature, or what to wear
          somewhere&rdquo; is strong. If a tool isn&apos;t firing, the
          description is almost always the reason — not the model.
        </Callout>

        <Callout kind="warn" title="return errors, don't throw them">
          When the city isn&apos;t found we <code>return</code> an object saying
          so, rather than throwing. The model reads it and tells the user
          something useful. A thrown error just breaks the stream.
        </Callout>

        <Callout kind="warn" title="naming across versions">
          <code>inputSchema</code> is the v5+ name. Up to v4 it was{" "}
          <code>parameters</code>. If you paste an old snippet you&apos;ll get a
          confusing type error — that&apos;s why.
        </Callout>
      </Section>

      <Section n="5" title="The client — rendering tool parts">
        <CodeBlock
          code={demo}
          file="components/demos/ToolsDemo.tsx"
          highlight={[76, 77, 91, 92, 93, 94, 130, 131, 132, 133]}
          maxHeight="520px"
        />

        <Card className="mt-4">
          <div className="mb-2 text-[12px] font-bold">
            A tool part&apos;s <code>state</code> lifecycle
          </div>
          <div className="space-y-2 text-[13px]">
            {[
              ["input-streaming", "The model is still writing the arguments.", "text-amber-700"],
              ["input-available", "Arguments complete. Your execute() is running.", "text-sky-700"],
              ["output-available", "Done — part.output has your return value.", "text-emerald-700"],
              ["output-error", "execute() threw. part.errorText says why.", "text-rose-700"],
            ].map(([s, d, c]) => (
              <div key={s} className="flex gap-3">
                <code className={`w-36 shrink-0 font-mono font-bold ${c}`}>
                  {s}
                </code>
                <span className="text-inksoft">{d}</span>
              </div>
            ))}
          </div>
        </Card>

        <Callout kind="ask" title="&ldquo;what is generative UI?&rdquo;">
          Exactly this. Instead of dumping <code>part.output</code> as JSON, you{" "}
          <code>switch</code> on <code>part.type</code> and render a real
          component — a weather card, a chart, a booking form. The model chose
          the data; React chose the pixels.
        </Callout>
      </Section>

      <Section n="6" title="Where this goes next">
        <Card>
          <div className="space-y-3 text-[13px]">
            {[
              ["Client-side tools", "Omit `execute` and the tool call is forwarded to the browser instead. Useful for things only the client can do — read geolocation, open a modal, confirm an action."],
              ["Human approval", "For destructive tools (send email, refund) you gate on approval before execute runs. The `approval-requested` / `approval-responded` states exist for exactly this."],
              ["MCP", "Model Context Protocol — a standard way to pull in whole toolsets from external servers instead of hand-writing each one. Worth knowing the acronym."],
              ["Agents", "A loop with tools and a stopping condition IS an agent. `ToolLoopAgent` in the SDK packages that pattern up."],
            ].map(([t, d]) => (
              <div key={t}>
                <strong>{t}</strong>
                <span className="text-inksoft"> — {d}</span>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <LessonNav slug="07-tool-calling" />
    </div>
  );
}
