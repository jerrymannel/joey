import { existsSync, readFileSync } from "node:fs";
import { getLink } from "@/src/engine/reading-list.ts";
import { jsonError } from "../../../_lib/respond.ts";

/** The saved PDF of one reading-list link (it lives in the KMS, outside the app). Only a path save-articles recorded is ever read. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pdf = /^\d+$/.test(id) ? getLink(Number(id))?.pdf : undefined;
  if (!pdf || !existsSync(/* turbopackIgnore: true */ pdf)) return jsonError(404, "no PDF");
  return new Response(readFileSync(/* turbopackIgnore: true */ pdf), { headers: { "Content-Type": "application/pdf" } });
}
