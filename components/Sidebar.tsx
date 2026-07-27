"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LESSONS, TAG_STYLE, hrefFor } from "@/lib/lessons";

export default function Sidebar({ keyPresent }: { keyPresent: boolean }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r border-line bg-panel lg:flex">
      <div className="border-b border-line px-5 py-4">
        <Link href="/" className="block">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-accent">
            Crash course
          </div>
          <div className="mt-0.5 text-lg font-bold leading-tight">
            Vercel AI SDK
          </div>
          <div className="text-xs text-inksoft">
            voice-first · full stack · Next.js
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3">
        {LESSONS.map((l) => {
          const href = hrefFor(l);
          const active = pathname === href;
          return (
            <Link
              key={l.num}
              href={href}
              className={`mb-1 block rounded-lg px-3 py-2.5 transition ${
                active
                  ? "bg-accentsoft ring-1 ring-indigo-200"
                  : "hover:bg-[#f4f2ee]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`font-mono text-[11px] ${
                    active ? "text-accent" : "text-inksoft"
                  }`}
                >
                  {l.num}
                </span>
                <span
                  className={`text-[13px] font-semibold ${
                    active ? "text-accent" : "text-ink"
                  }`}
                >
                  {l.title}
                </span>
              </div>
              <div className="mt-0.5 pl-7 text-[11px] leading-snug text-inksoft">
                {l.blurb}
              </div>
              <div className="mt-1 flex items-center gap-1.5 pl-7">
                <span
                  className={`rounded px-1.5 py-px text-[10px] font-medium uppercase tracking-wide ring-1 ${TAG_STYLE[l.tag]}`}
                >
                  {l.tag}
                </span>
                <span className="text-[10px] text-inksoft">{l.minutes} min</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line px-5 py-3">
        <div className="flex items-center gap-2 text-[11px]">
          <span
            className={`h-2 w-2 rounded-full ${
              keyPresent ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          <span className={keyPresent ? "text-emerald-700" : "text-amber-700"}>
            {keyPresent ? "API key loaded" : "No API key — lesson 08 still works"}
          </span>
        </div>
      </div>
    </aside>
  );
}
