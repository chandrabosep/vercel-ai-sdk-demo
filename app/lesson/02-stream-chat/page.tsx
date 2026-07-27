import CodeBlock from "@/components/CodeBlock";
import ChatDemo from "@/components/demos/ChatDemo";
import { Callout, Card, FileTree, LessonHeader, LessonNav, Section, Steps } from "@/components/ui";
import { readSource } from "@/lib/source";

export default async function Page() {
  const route = await readSource("app/api/chat/route.ts");
  const demo = await readSource("components/demos/ChatDemo.tsx");

  return (
    <div>
      <LessonHeader
        num="02"
        title="streamText + useChat"
        goal="The pattern every AI SDK interview touches. Two files: a route that streams, and a hook that renders. Learn the shape by heart — you should be able to type both from memory."
      />

      <Section n="1" title="Try it — watch the status pill change">
        <ChatDemo />
        <Callout kind="tip">
          Send a long question and hit <code>stop()</code> mid-stream. Then hit{" "}
          <code>regenerate()</code>. Those two buttons exist because{" "}
          <code>useChat</code> hands you the functions for free — knowing they
          exist is worth mentioning.
        </Callout>
      </Section>

      <Section n="2" title="The files involved">
        <FileTree
          files={[
            {
              path: "components/demos/ChatDemo.tsx",
              role: "client",
              note: "useChat lives here. Renders messages, owns the input state.",
            },
            {
              path: "app/api/chat/route.ts",
              role: "server",
              note: "streamText. Converts UI messages → model messages → a stream.",
            },
          ]}
        />
      </Section>

      <Section n="3" title="The server side — 3 moving parts">
        <CodeBlock
          code={route}
          file="app/api/chat/route.ts"
          highlight={[35, 39, 40, 41, 42, 43, 44, 45, 46, 50]}
        />

        <Callout kind="key" title="the two message formats — this is the #1 bug">
          <ul>
            <li>
              <code>UIMessage</code> — what the browser holds. Has{" "}
              <code>id</code>, <code>role</code>, and a <code>parts[]</code>{" "}
              array (text, tool calls, files).
            </li>
            <li>
              <code>ModelMessage</code> — what the LLM wants. Just{" "}
              <code>&#123; role, content &#125;</code>.
            </li>
            <li>
              <code>convertToModelMessages()</code> is the bridge, and in v7 you{" "}
              <strong>await</strong> it.
            </li>
          </ul>
          Pass UI messages straight to the model and you get a cryptic provider
          error. Say &ldquo;I need to convert UI messages to model
          messages&rdquo; while typing and you look like you&apos;ve done this
          before.
        </Callout>

        <Callout kind="warn" title="no await on streamText">
          <code>const result = streamText(&#123;...&#125;)</code> — no{" "}
          <code>await</code>. It returns immediately with an object full of
          streams and promises. <code>generateText</code> is the awaited one.
          Mixing these up is a classic slip.
        </Callout>

        <Callout kind="warn" title="the server is stateless">
          <code>useChat</code> POSTs the <strong>entire</strong> conversation on
          every turn. There is no session. If they ask &ldquo;how would you
          persist chats?&rdquo; the answer is: save <code>messages</code> to a DB
          in an <code>onFinish</code>/<code>onEnd</code> callback, keyed by a
          chat id you pass through.
        </Callout>
      </Section>

      <Section n="4" title="The client side — what changed in v5+">
        <Card className="mb-4">
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-inksoft">
                  <th className="pb-2 pr-4 font-semibold">Old tutorials (v3/v4)</th>
                  <th className="pb-2 font-semibold">Now (v5, v6, v7)</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[11.5px]">
                {[
                  ["const { input, handleInputChange } = useChat()", "you own useState for input"],
                  ["handleSubmit(e)", "sendMessage({ text: input })"],
                  ["message.content", "message.parts.map(p => …)"],
                  ["isLoading", 'status === "streaming"'],
                  ['useChat({ api: "/api/chat" })', "useChat({ transport: new DefaultChatTransport({ api }) })"],
                ].map(([a, b]) => (
                  <tr key={a} className="border-b border-line/60">
                    <td className="py-1.5 pr-4 text-rose-700 line-through decoration-rose-300">
                      {a}
                    </td>
                    <td className="py-1.5 text-emerald-700">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <CodeBlock
          code={demo}
          file="components/demos/ChatDemo.tsx"
          highlight={[27, 28, 29, 30, 33, 128, 129, 130, 131, 132, 133, 134]}
          maxHeight="500px"
        />

        <Callout kind="key" title="why parts[] instead of content">
          A single assistant message can contain a sentence, then a tool call,
          then more text, then an image. <code>parts[]</code> models that.{" "}
          <code>content</code> couldn&apos;t. You&apos;ll see this pay off in
          lesson 07.
        </Callout>
      </Section>

      <Section n="5" title="The four status values">
        <Card>
          <div className="space-y-2">
            {[
              ["ready", "Idle. Safe to send. Enable the input.", "text-indigo-700"],
              ["submitted", "Request sent, no bytes back yet. Show a spinner.", "text-amber-700"],
              ["streaming", "Chunks arriving. Show a stop button.", "text-emerald-700"],
              ["error", "Failed. `error` holds the Error object.", "text-rose-700"],
            ].map(([s, d, c]) => (
              <div key={s} className="flex gap-3 text-[13px]">
                <code className={`w-24 shrink-0 font-mono font-bold ${c}`}>
                  {s}
                </code>
                <span className="text-inksoft">{d}</span>
              </div>
            ))}
          </div>
        </Card>
        <Callout kind="ask" title="&ldquo;how do you show a loading state?&rdquo;">
          Don&apos;t say <code>isLoading</code> — it was removed. Say: &ldquo;I
          check <code>status</code>. <code>submitted</code> means no first token
          yet so I show a spinner; <code>streaming</code> means text is arriving
          so I show a stop button instead.&rdquo;
        </Callout>
      </Section>

      <LessonNav slug="02-stream-chat" />
    </div>
  );
}
