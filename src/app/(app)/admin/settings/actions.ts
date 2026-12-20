"use server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { UPLOAD_DIR } from "@/lib/uploads";
import { uuidv7 } from "@/lib/uuid";
import { audit } from "@/server/audit";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveGeneralSettings(f: FormData) {
  const actor = await requireUser("setup.system");
  const [org] = await db.select().from(t.organisation).limit(1);
  if (!org) redirect("/admin/settings?err=Organisation+not+found");

  const timezone = s(f, "timezone") || "Australia/Brisbane";
  const weekStart = Number(s(f, "weekStart") || "1");
  const currency = s(f, "currency") || "AUD";
  const nextSettings = {
    ...(org.settings ?? {}),
    enforceGps: s(f, "enforceGps") || "always",
    nameFormat: s(f, "nameFormat") || "first_last",
  };

  await db.update(t.organisation).set({ timezone, weekStart, currency, settings: nextSettings }).where(eq(t.organisation.id, org.id));
  await audit(actor.id, "settings.general", "organisation", org.id, { timezone, weekStart, currency });
  revalidatePath("/admin/settings");
  redirect("/admin/settings?tab=general&ok=General+settings+saved.");
}

export async function saveAccountDetails(f: FormData) {
  const actor = await requireUser("setup.system");
  const [org] = await db.select().from(t.organisation).limit(1);
  if (!org) redirect("/admin/settings?err=Organisation+not+found");

  const name = s(f, "businessName") || org.name;
  const addressLine1 = s(f, "addressLine1");
  const addressLine2 = s(f, "addressLine2");
  const suburb = s(f, "suburb");
  const state = s(f, "state");
  const postcode = s(f, "postcode");
  const country = s(f, "country") || "Australia";

  const fullAddress = [addressLine1, addressLine2, suburb, state, postcode, country].filter(Boolean).join(", ");
  const nextSettings = {
    ...(org.settings ?? {}),
    addressLine1,
    addressLine2,
    suburb,
    state,
    postcode,
    country,
  };

  await db
    .update(t.organisation)
    .set({ name, tradingName: name, address: fullAddress || org.address, settings: nextSettings })
    .where(eq(t.organisation.id, org.id));
  await audit(actor.id, "settings.account", "organisation", org.id, { name });
  revalidatePath("/admin/settings");
  redirect("/admin/settings?tab=account&ok=Account+details+saved.");
}

export async function saveEmployeeSettings(f: FormData) {
  const actor = await requireUser("setup.system");
  const [org] = await db.select().from(t.organisation).limit(1);
  if (!org) redirect("/admin/settings?err=Organisation+not+found");

  const file = f.get("defaultPhoto");
  let defaultPhotoKey = org.settings?.defaultPhotoKey;

  if (file instanceof File && file.size > 0) {
    const extMap: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    const ext = extMap[file.type];
    if (!ext) redirect("/admin/settings?tab=employees&err=Photo+must+be+JPEG,+PNG,+or+WebP.");
    if (file.size > 10 * 1024 * 1024) redirect("/admin/settings?tab=employees&err=Photo+must+be+10+MB+or+smaller.");
    const key = `${uuidv7()}.${ext}`;
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, key), Buffer.from(await file.arrayBuffer()));
    defaultPhotoKey = key;
  }

  await db
    .update(t.organisation)
    .set({ settings: { ...(org.settings ?? {}), defaultPhotoKey } })
    .where(eq(t.organisation.id, org.id));
  await audit(actor.id, "settings.employees", "organisation", org.id, { defaultPhotoKey });
  revalidatePath("/admin/settings");
  redirect("/admin/settings?tab=employees&ok=Employee+settings+saved.");
}
