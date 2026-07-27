import CodeBlock from "@/components/CodeBlock";
import ObjectDemo from "@/components/demos/ObjectDemo";
import { Callout, Card, FileTree, LessonHeader, LessonNav, Section } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const route = await readSource("app/api/object/route.ts");

  return (
    <div>
      <LessonHeader
        num="06"
        title="Structured output — make the model return JSON"
        goal="Strings are useless if you need to write to a database or branch on a value. Describe the shape with Zod and the SDK validates the model's answer before it reaches you."
      />

      <Section n="1" title="Try it">
        <Card>
          <ObjectDemo />
        </Card>
        <Callout kind="tip" title="notice the combo">
          The input here is a call transcript — exactly what lesson 03 produces.
          <strong> STT → structured extraction</strong> is a real product:
          &ldquo;summarise every support call into tickets automatically&rdquo;.
          Good thing to propose if they leave the brief open.
        </Callout>
      </Section>

      <Section n="2" title="The files involved">
        <FileTree
          files={[
            {
              path: "app/api/object/route.ts",
              role: "server",
              note: "The Zod schema + generateObject.",
            },
            {
              path: "components/demos/ObjectDemo.tsx",
              role: "client",
              note: "Renders the typed object as a UI instead of a JSON blob.",
            },
          ]}
        />
      </Section>

      <Section n="3" title="The code">
        <CodeBlock
          code={route}
          file="app/api/object/route.ts"
          highlight={[28, 29, 30, 31, 32, 33, 34, 52, 53, 54, 55, 56, 57, 58, 59]}
          maxHeight="620px"
        />

        <Callout kind="key" title="the schema IS the prompt">
          Every <code>.describe()</code> is sent to the model as part of the
          JSON Schema. Vague descriptions produce bad data. Compare:
          <ul>
            <li>
              <code>z.number()</code> — model guesses what scale you mean
            </li>
            <li>
              <code>
                z.number().int().min(1).max(5).describe(&quot;1 = whenever, 5 =
                drop everything&quot;)
              </code>{" "}
              — model knows exactly
            </li>
          </ul>
          Saying &ldquo;I treat the schema as prompt engineering&rdquo; is a
          strong line.
        </Callout>

        <Callout kind="warn" title="use .nullable(), not .optional()">
          Most providers&apos; strict JSON mode requires every key to be present.{" "}
          <code>.optional()</code> means &ldquo;the key may be missing&rdquo; and
          can be rejected; <code>.nullable()</code> means &ldquo;the key is there
          and may be null&rdquo;, which always works. This trips people up
          constantly.
        </Callout>
      </Section>

      <Section n="4" title="Two ways to do it in v7">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[12px] font-bold text-accent">
                generateObject — dedicated
              </div>
              <CodeBlock
                code={`const { object } = await generateObject({
  model: chatModel(),
  schema: MySchema,
  prompt: text,
});`}
              />
              <p className="mt-2 text-[12px] leading-relaxed text-inksoft">
                Simplest. Use it when JSON is all you want. There is a streaming
                twin, <code>streamObject</code>, plus a{" "}
                <code>useObject</code> hook for partial rendering.
              </p>
            </div>
            <div>
              <div className="mb-1.5 text-[12px] font-bold text-accent">
                generateText + Output.object — newer
              </div>
              <CodeBlock
                code={`const { output } = await generateText({
  model: chatModel(),
  output: Output.object({ schema: MySchema }),
  tools: { /* also allowed! */ },
  prompt: text,
});`}
              />
              <p className="mt-2 text-[12px] leading-relaxed text-inksoft">
                Lets you combine structured output <em>with</em> tool calling in
                one request. Mention this if they ask about doing both.
              </p>
            </div>
          </div>
        </Card>
      </Section>

      <Section n="5" title="Questions they might ask">
        <Card>
          <div className="space-y-4">
            {[
              [
                "What if the model returns something invalid?",
                "The SDK throws `NoObjectGeneratedError`. It carries `.text` (what the model actually said) and `.cause`. In production: catch it, retry once with the error fed back in, then fall back to a safe default.",
              ],
              [
                "Can you stream a big object?",
                "`streamObject` gives you `partialObjectStream` — a deep-partial version of your type that fills in progressively. Pair it with the `useObject` hook to render fields as they arrive.",
              ],
              [
                "How is this different from just asking for JSON in the prompt?",
                "Three things: the schema goes to the provider as a real JSON-Schema constraint (not a suggestion), the reply is parsed and validated against Zod, and you get full TypeScript types out the other end. Prompt-and-pray gives you none of that.",
              ],
              [
                "Enums vs free strings?",
                "Always enum when the set is known. `z.enum(['positive','neutral','negative'])` can't return 'quite happy actually'. Free strings mean you're writing normalisation code forever.",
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

      <LessonNav slug="06-structured-output" />
    </div>
  );
}
