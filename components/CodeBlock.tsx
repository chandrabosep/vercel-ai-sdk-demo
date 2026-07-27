/**
 * A tiny syntax highlighter + line-numbered code viewer.
 * No dependency — deliberately simple so it can't break the demo.
 *
 * Props:
 *   code       the source text
 *   file       label shown in the header bar (e.g. "app/api/tts/route.ts")
 *   highlight  line numbers to visually mark, e.g. [12, 13, 14]
 *   start      renumber from this line (when showing an excerpt)
 */

import { Fragment } from "react";

const KEYWORDS = new Set([
  "import", "from", "export", "default", "const", "let", "var", "function",
  "async", "await", "return", "if", "else", "for", "while", "new", "type",
  "interface", "extends", "as", "of", "in", "try", "catch", "finally",
  "throw", "class", "null", "undefined", "true", "false", "void", "typeof",
]);

/**
 * ONE pass, left to right. Every character is emitted exactly once, either
 * inside a token span or as escaped plain text.
 *
 * This matters: an earlier version chained several `.replace()` passes, so a
 * later pass happily matched the word `class` inside the `class="tok-f"`
 * attribute an earlier pass had just written. That produced unbalanced HTML
 * and a React hydration mismatch. Single pass, no re-entry, no corruption.
 */
const TOKEN = new RegExp(
  [
    "(?<comment>(?<![:\\w])\\/\\/.*$|\\/\\*.*?\\*\\/)",
    "(?<string>'[^']*'|\"[^\"]*\"|`[^`]*`)",
    "(?<num>\\b\\d+(?:\\.\\d+)?\\b)",
    "(?<word>[A-Za-z_$][\\w$]*)",
  ].join("|"),
  "g",
);

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightLine(raw: string): string {
  const trimmed = raw.trimStart();

  // Whole-line comments. This repo is full of them, including JSDoc blocks
  // whose continuation lines start with `*`. Handled up front so the
  // tokenizer never has to reason about them.
  if (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/*") ||
    trimmed.startsWith("*")
  ) {
    return `<span class="tok-c">${escapeHtml(raw)}</span>`;
  }

  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;

  while ((m = TOKEN.exec(raw)) !== null) {
    // plain text sitting between the previous token and this one
    out += escapeHtml(raw.slice(last, m.index));

    const g = m.groups!;
    const text = escapeHtml(m[0]);

    if (g.comment) {
      out += `<span class="tok-c">${text}</span>`;
    } else if (g.string) {
      out += `<span class="tok-s">${text}</span>`;
    } else if (g.num) {
      out += `<span class="tok-n">${text}</span>`;
    } else if (KEYWORDS.has(m[0])) {
      out += `<span class="tok-k">${text}</span>`;
    } else if (/^\s*\(/.test(raw.slice(m.index + m[0].length))) {
      // an identifier immediately followed by "(" is a call
      out += `<span class="tok-f">${text}</span>`;
    } else {
      out += text;
    }

    last = m.index + m[0].length;
    if (m[0].length === 0) TOKEN.lastIndex++; // guard against zero-width loops
  }

  out += escapeHtml(raw.slice(last));
  return out;
}

export default function CodeBlock({
  code,
  file,
  highlight = [],
  start = 1,
  maxHeight = "none",
}: {
  code: string;
  file?: string;
  highlight?: number[];
  start?: number;
  maxHeight?: string;
}) {
  const lines = code.replace(/\n+$/, "").split("\n");
  const hl = new Set(highlight);

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      {file && (
        <div className="flex items-center gap-2 border-b border-[#313244] bg-[#181825] px-3 py-1.5">
          <span className="flex gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-[#f38ba8]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#f9e2af]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#a6e3a1]" />
          </span>
          <span className="font-mono text-[11px] text-[#a6adc8]">{file}</span>
        </div>
      )}
      <pre className="code py-2" style={{ maxHeight, overflowY: "auto" }}>
        <code>
          {lines.map((l, i) => {
            const n = i + start;
            return (
              <Fragment key={n}>
                <span className={`row${hl.has(n) ? " hl" : ""}`}>
                  <span className="ln">{n}</span>
                  <span
                    dangerouslySetInnerHTML={{ __html: highlightLine(l) || " " }}
                  />
                </span>
              </Fragment>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
