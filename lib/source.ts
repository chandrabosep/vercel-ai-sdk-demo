/**
 * Reads this app's OWN source files off disk so the "here's the code" panels
 * show the real, current file — never a copy-paste that drifts out of date.
 *
 * Server-only (uses node:fs). Lesson pages are React Server Components, so
 * they can call this directly during render.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

export async function readSource(relPath: string): Promise<string> {
  try {
    const abs = path.join(process.cwd(), relPath);
    return await readFile(abs, "utf8");
  } catch {
    return `// Could not read ${relPath} — open it in your editor instead.`;
  }
}

/** Read several files at once. Returns [{ path, code }] in the same order. */
export async function readSources(relPaths: string[]) {
  return Promise.all(
    relPaths.map(async (p) => ({ path: p, code: await readSource(p) })),
  );
}
