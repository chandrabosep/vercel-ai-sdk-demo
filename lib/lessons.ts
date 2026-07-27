/**
 * Central lesson list. Drives the sidebar + prev/next buttons.
 * Pure data, no React — safe to import from server and client components.
 */

export type Lesson = {
  slug: string;
  num: string;
  title: string;
  blurb: string;
  /** Shown as a chip in the sidebar. */
  tag: "core" | "voice" | "ui" | "ref";
  /** Roughly how long to read + play with it. */
  minutes: number;
};

export const LESSONS: Lesson[] = [
  {
    slug: "",
    num: "00",
    title: "Start here",
    blurb: "The 5 functions that are the whole SDK, and how a request flows.",
    tag: "core",
    minutes: 6,
  },
  {
    slug: "01-generate-text",
    num: "01",
    title: "generateText",
    blurb: "The simplest possible call. One prompt in, one string out.",
    tag: "core",
    minutes: 5,
  },
  {
    slug: "02-stream-chat",
    num: "02",
    title: "streamText + useChat",
    blurb: "The chat pattern every interviewer expects you to know.",
    tag: "core",
    minutes: 10,
  },
  {
    slug: "03-speech-to-text",
    num: "03",
    title: "Speech → Text (STT)",
    blurb: "Record from the mic, send the blob, get a transcript back.",
    tag: "voice",
    minutes: 10,
  },
  {
    slug: "04-text-to-speech",
    num: "04",
    title: "Text → Speech (TTS)",
    blurb: "Type a sentence, hear it spoken. Pick a voice.",
    tag: "voice",
    minutes: 7,
  },
  {
    slug: "05-voice-assistant",
    num: "05",
    title: "Voice assistant (the big one)",
    blurb: "STT → LLM → TTS in one loop. This is the likely interview task.",
    tag: "voice",
    minutes: 15,
  },
  {
    slug: "06-structured-output",
    num: "06",
    title: "Structured output + Zod",
    blurb: "Force the model to return typed JSON instead of prose.",
    tag: "core",
    minutes: 8,
  },
  {
    slug: "07-tool-calling",
    num: "07",
    title: "Tool calling",
    blurb: "Let the model run your functions, then answer with the result.",
    tag: "core",
    minutes: 10,
  },
  {
    slug: "08-browser-speech",
    num: "08",
    title: "Browser speech (no API key)",
    blurb: "Free built-in STT/TTS. Your backup plan if the key dies.",
    tag: "ui",
    minutes: 6,
  },
  {
    slug: "09-cheatsheet",
    num: "09",
    title: "Cheat sheet",
    blurb: "Every import, gotcha, and 'what if they ask…' in one page.",
    tag: "ref",
    minutes: 8,
  },
];

export const hrefFor = (l: Lesson) => (l.slug ? `/lesson/${l.slug}` : "/");

export const findLesson = (slug: string) =>
  LESSONS.find((l) => l.slug === slug);

export function neighbours(slug: string) {
  const i = LESSONS.findIndex((l) => l.slug === slug);
  return {
    prev: i > 0 ? LESSONS[i - 1] : null,
    next: i >= 0 && i < LESSONS.length - 1 ? LESSONS[i + 1] : null,
  };
}

export const TAG_STYLE: Record<Lesson["tag"], string> = {
  core: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  voice: "bg-rose-50 text-rose-700 ring-rose-200",
  ui: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ref: "bg-amber-50 text-amber-700 ring-amber-200",
};
