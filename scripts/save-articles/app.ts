import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { output, param, runDir, taskDir } from "../joey.ts";
import { markLink } from "../../src/engine/reading-list.ts";
import { runInTab, shellQuote } from "../../src/engine/herdr.ts";

/**
 * For each `{ url, publication, title, date }` in RUN_DIR/articles.json: prints the page to `<kms>/publications/<pub>/<pub>-<title>.pdf` with headless Chrome
 * (JOEY_CHROME_BIN, default the macOS app) and appends `| # | date | [title](url) | [PDF](file) |` to `<kms>/publications/<pub>/<pub>.md`. An article already in
 * that table is skipped. Each link is marked saved (with its title and PDF) or failed on the reading list; a failed one is tried again next run.
 * ponytail: headless Chrome has its own empty profile — paywalled or signed-in pages print as their logged-out view.
 */
const CHROME = process.env.JOEY_CHROME_BIN ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const kms = param("kms")!;
type Article = { url: string; publication: string; title: string; date?: string };
const articles: Article[] = JSON.parse(readFileSync(join(runDir, "articles.json"), "utf8"));
const slug = (s: string, max: number) =>
  s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "") || "untitled";
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local

const done = new Set<string>();
const lines: string[] = [];
for (const a of articles) {
  const pub = slug(a.publication, 40);
  const dir = join(kms, "publications", pub);
  const index = join(dir, `${pub}.md`);
  const file = `${pub}-${slug(a.title, 80)}.pdf`;
  if (existsSync(index) && readFileSync(index, "utf8").includes(`](${a.url})`)) {
    done.add(a.url);
    markLink(a.url, "saved", a.title, existsSync(join(dir, file)) ? join(dir, file) : null);
    lines.push(`- already saved: ${a.title} (${index})`);
    continue;
  }
  mkdirSync(dir, { recursive: true });
  const pdf = join(dir, file);
  const profile = mkdtempSync(join(tmpdir(), "joey-chrome-"));
  const args = ["--headless", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000", `--user-data-dir=${profile}`, `--print-to-pdf=${pdf}`, a.url];
  const { exitCode, timedOut } = await runInTab(taskDir, "chrome:pdf", [CHROME, ...args].map(shellQuote).join(" "), 120_000);
  rmSync(profile, { recursive: true, force: true });
  if (!existsSync(pdf) || statSync(pdf).size === 0) {
    console.error(`Failed: ${a.url} (exit ${exitCode}${timedOut ? ", timed out" : ""})`);
    markLink(a.url, "failed", a.title);
    lines.push(`- FAILED, left on the reading list: ${a.title} (${a.url})`);
    continue;
  }
  if (!existsSync(index)) writeFileSync(index, `# ${a.publication}\n\n| # | Date | Title | PDF |\n|---|---|---|---|\n`);
  const n = readFileSync(index, "utf8").split("\n").filter((l) => /^\| \d+ \|/.test(l)).length + 1;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(a.date ?? "") ? a.date : today;
  appendFileSync(index, `| ${n} | ${date} | [${cell(a.title)}](${a.url}) | [PDF](${file}) |\n`);
  done.add(a.url);
  markLink(a.url, "saved", a.title, pdf);
  console.log(`Saved ${a.url} → ${pdf}`);
  lines.push(`- ${a.title}: ${pdf}`);
}

output(`${done.size} of ${articles.length} article(s) saved under ${join(kms, "publications")}:\n\n${lines.join("\n")}\n`);
