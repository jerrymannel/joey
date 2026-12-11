import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { output, runDir } from "../joey.ts";
import { unsavedLinks } from "../../src/engine/reading-list.ts";

/** Copies the unsaved links on the reading list (pending, or failed last run) to RUN_DIR/links.txt and outputs them. save-articles marks what it saved. */
const links = unsavedLinks();
if (links.length === 0) {
  console.error("Nothing on the reading list to save");
  process.exit(1);
}
writeFileSync(join(runDir, "links.txt"), `${links.join("\n")}\n`);
console.log(`${links.length} link(s) on the reading list`);
output(`${links.length} link(s) on the reading list:\n\n${links.map((l) => `- ${l}`).join("\n")}\n`);
