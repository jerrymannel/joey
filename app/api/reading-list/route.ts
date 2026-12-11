import { NextResponse } from "next/server";
import { addLink, listLinks } from "@/src/engine/reading-list.ts";
import { jsonError } from "../_lib/respond.ts";

export function GET() {
  return NextResponse.json(listLinks());
}

/**
 * Adds `{ url }` to the reading list (the Chrome extension's "Add to list"). JSON only: a web page can't send that cross-origin without a CORS
 * preflight, which this route never answers, so only the extension (host_permissions) can add links. A link added before (in any status) is a
 * duplicate: `{ added: false, item }`.
 */
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return jsonError(415, "send JSON");
  const body = await request.json().catch(() => ({}));
  let url: URL;
  try {
    url = new URL(String(body.url));
  } catch {
    return jsonError(400, "not a URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return jsonError(400, "only http(s) links");
  const { added, item } = addLink(url.href);
  return NextResponse.json({ added, item }, { status: added ? 201 : 200 });
}
