import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("links are normalized, a duplicate is caught in any status, and reading-list.txt is imported once", async () => {
  const dir = mkdtempSync(join(tmpdir(), "joey-rl-test-"));
  process.env.DATA_DB_PATH = join(dir, "data.db");
  writeFileSync(join(dir, "reading-list.txt"), "https://old.example/a\n");
  try {
    const { addLink, listLinks, markLink, unsavedLinks } = await import(`./reading-list.ts?t=${Date.now()}`);
    assert.equal(addLink("https://Example.com/post?id=1&utm_source=x#top").added, true);
    assert.equal(addLink("https://example.com/post?id=1&fbclid=abc").added, false);
    assert.equal(addLink("https://example.com/post?id=2").added, true);
    assert.ok(existsSync(join(dir, "reading-list.txt.imported")));
    markLink("https://example.com/post?id=1", "saved", "Post", "/kms/post.pdf");
    const dup = addLink("https://example.com/post?id=1");
    assert.deepEqual([dup.added, dup.item.status, dup.item.pdf], [false, "saved", "/kms/post.pdf"]);
    assert.deepEqual(unsavedLinks(), ["https://old.example/a", "https://example.com/post?id=2"]);
    assert.equal(listLinks().length, 3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
