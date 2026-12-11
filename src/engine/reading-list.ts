import { existsSync, readFileSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { dataDbPath, getDataDb } from "./db.ts";

/**
 * The reading list (the Chrome extension's "Add to list"), `reading_list` in data.db: every link ever added, so a link saved last month is still a
 * duplicate today. `pending` until save-articles saves it (`saved`, with its title and PDF) or fails to (`failed`, retried next run).
 */
export type ReadingListStatus = "pending" | "saved" | "failed";
export type ReadingListItem = { id: number; url: string; addedAt: string; title: string | null; pdf: string | null; status: ReadingListStatus };

const TRACKING = /^(utm_.*|fbclid|gclid|mc_cid|mc_eid)$/;

/** The form a link is stored and compared in: no `#fragment`, no tracking params, lower-case host (URL does that). */
export function normalizeUrl(input: string): string {
  const url = new URL(input);
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) if (TRACKING.test(key)) url.searchParams.delete(key);
  return url.href;
}

function db() {
  const d = getDataDb();
  // The list used to be reading-list.txt; carry its links over once.
  const txt = join(dirname(dataDbPath()), "reading-list.txt");
  if (existsSync(txt)) {
    for (const line of readFileSync(txt, "utf8").split("\n").filter(Boolean)) addLink(line, d);
    renameSync(txt, `${txt}.imported`);
  }
  return d;
}

const row = (r: Record<string, unknown>): ReadingListItem => ({
  id: r.id as number,
  url: r.url as string,
  addedAt: r.added_at as string,
  title: r.title as string | null,
  pdf: r.pdf as string | null,
  status: r.status as ReadingListStatus,
});

/** Adds a link (normalized) unless it was ever added before; a duplicate comes back with `added: false` and the existing item. */
export function addLink(input: string, d = db()): { added: boolean; item: ReadingListItem } {
  const url = normalizeUrl(input);
  const added = d.prepare("INSERT INTO reading_list (url, added_at) VALUES (?, ?) ON CONFLICT (url) DO NOTHING").run(url, new Date().toISOString()).changes > 0;
  return { added, item: row(d.prepare("SELECT * FROM reading_list WHERE url = ?").get(url) as Record<string, unknown>) };
}

export function listLinks(): ReadingListItem[] {
  return (db().prepare("SELECT * FROM reading_list ORDER BY id DESC").all() as Record<string, unknown>[]).map(row);
}

export function getLink(id: number): ReadingListItem | undefined {
  const r = db().prepare("SELECT * FROM reading_list WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  return r && row(r);
}

/** The links still to save: pending, and those that failed last time. */
export function unsavedLinks(): string[] {
  return (db().prepare("SELECT url FROM reading_list WHERE status != 'saved' ORDER BY id").all() as { url: string }[]).map((r) => r.url);
}

export function markLink(url: string, status: "saved" | "failed", title: string, pdf: string | null = null): void {
  db().prepare("UPDATE reading_list SET status = ?, title = ?, pdf = COALESCE(?, pdf) WHERE url = ?").run(status, title, pdf, url);
}
