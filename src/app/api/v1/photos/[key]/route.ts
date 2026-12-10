import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/uploads";
import { apiUser } from "@/lib/session";
import { can } from "@/lib/permissions";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(_req: Request, ctx: { params: Promise<{ key: string }> }) {
  const u = await apiUser();
  if (u instanceof Response) return u;
  if (!can(u.role, "timesheets.view") && !can(u.role, "setup.people")) {
    return Response.json({ error: "You don't have access to do that" }, { status: 403 });
  }
  const { key } = await ctx.params;
  const m = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(key);
  if (!m) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(UPLOAD_DIR, key));
    return new Response(buf, { headers: { "content-type": MIME[m[1]], "cache-control": "private, max-age=86400" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
