/**
 * Small presentational building blocks shared by every lesson page.
 * Server-safe (no hooks, no browser APIs).
 */

import Link from "next/link";
import { hrefFor, neighbours } from "@/lib/lessons";

/* ── page header ─────────────────────────────────────────────────────────── */
export function LessonHeader({
  num,
  title,
  goal,
}: {
  num: string;
  title: string;
  goal: string;
}) {
  return (
    <header className="mb-7 border-b border-line pb-5">
      <div className="font-mono text-xs text-accent">LESSON {num}</div>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-inksoft">
        {goal}
      </p>
    </header>
  );
}

/* ── section wrapper ─────────────────────────────────────────────────────── */
export function Section({
  n,
  title,
  children,
}: {
  n?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-9">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
        {n && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent font-mono text-[11px] text-white">
            {n}
          </span>
        )}
        {title}
      </h2>
      {children}
    </section>
  );
}

/* ── white card ──────────────────────────────────────────────────────────── */
export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-line bg-panel p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}
    >
      {children}
    </div>
  );
}

/* ── coloured callout ────────────────────────────────────────────────────── */
const CALLOUT = {
  tip: { ring: "ring-indigo-200", bg: "bg-indigo-50", label: "💡 Tip", text: "text-indigo-900" },
  warn: { ring: "ring-amber-200", bg: "bg-amber-50", label: "⚠️ Gotcha", text: "text-amber-900" },
  ask: { ring: "ring-violet-200", bg: "bg-violet-50", label: "🎤 If they ask…", text: "text-violet-900" },
  key: { ring: "ring-emerald-200", bg: "bg-emerald-50", label: "🔑 Key idea", text: "text-emerald-900" },
} as const;

export function Callout({
  kind = "tip",
  title,
  children,
}: {
  kind?: keyof typeof CALLOUT;
  title?: string;
  children: React.ReactNode;
}) {
  const c = CALLOUT[kind];
  return (
    <div className={`my-4 rounded-lg ${c.bg} px-4 py-3 ring-1 ${c.ring}`}>
      <div className={`mb-1 text-xs font-bold ${c.text}`}>
        {c.label}
        {title ? ` — ${title}` : ""}
      </div>
      <div className={`note text-[13.5px] ${c.text}`}>{children}</div>
    </div>
  );
}

/* ── numbered step list ("what happens when you click") ──────────────────── */
export function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accentsoft font-mono text-[10px] font-bold text-accent ring-1 ring-indigo-200">
            {i + 1}
          </span>
          <span className="note flex-1 text-[13.5px] leading-relaxed">{it}</span>
        </li>
      ))}
    </ol>
  );
}

/* ── file tree ───────────────────────────────────────────────────────────── */
export function FileTree({
  files,
}: {
  files: { path: string; note: string; role?: "client" | "server" | "shared" }[];
}) {
  const badge = {
    client: "bg-sky-50 text-sky-700 ring-sky-200",
    server: "bg-rose-50 text-rose-700 ring-rose-200",
    shared: "bg-stone-100 text-stone-600 ring-stone-200",
  };
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-panel">
      {files.map((f, i) => (
        <div
          key={f.path}
          className={`flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3 ${
            i > 0 ? "border-t border-line" : ""
          }`}
        >
          <code className="shrink-0 font-mono text-[12px] text-accent">
            {f.path}
          </code>
          {f.role && (
            <span
              className={`w-fit shrink-0 rounded px-1.5 py-px text-[10px] font-medium uppercase ring-1 ${badge[f.role]}`}
            >
              {f.role}
            </span>
          )}
          <span className="text-[12.5px] leading-snug text-inksoft">
            {f.note}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── prev / next ─────────────────────────────────────────────────────────── */
export function LessonNav({ slug }: { slug: string }) {
  const { prev, next } = neighbours(slug);
  return (
    <div className="mt-12 flex items-stretch justify-between gap-3 border-t border-line pt-6">
      {prev ? (
        <Link
          href={hrefFor(prev)}
          className="flex-1 rounded-lg border border-line bg-panel px-4 py-3 transition hover:border-accent"
        >
          <div className="text-[11px] text-inksoft">← Previous</div>
          <div className="text-sm font-semibold">
            {prev.num} · {prev.title}
          </div>
        </Link>
      ) : (
        <div className="flex-1" />
      )}
      {next ? (
        <Link
          href={hrefFor(next)}
          className="flex-1 rounded-lg border border-line bg-panel px-4 py-3 text-right transition hover:border-accent"
        >
          <div className="text-[11px] text-inksoft">Next →</div>
          <div className="text-sm font-semibold">
            {next.num} · {next.title}
          </div>
        </Link>
      ) : (
        <div className="flex-1" />
      )}
    </div>
  );
}
