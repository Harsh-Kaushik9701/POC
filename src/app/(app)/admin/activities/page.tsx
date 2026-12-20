import { ilike, or } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { ActivitiesDirectory, type ActivityRow } from "./ActivitiesDirectory";

export const metadata = { title: "Activities" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function AdminActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; q?: string; page?: string }>;
}) {
  await requireUser("setup.system");
  const sp = await searchParams;

  const q = (sp.q ?? "").trim();
  const rows = await db
    .select()
    .from(t.activityTypes)
    .where(q ? or(ilike(t.activityTypes.code, `%${q}%`), ilike(t.activityTypes.name, `%${q}%`)) : undefined)
    .orderBy(t.activityTypes.code);

  const totalFiltered = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const rawPage = Number(sp.page ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(Math.floor(rawPage), totalPages) : 1;

  const pageRows: ActivityRow[] = rows
    .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
    .map((a) => ({
      id: a.id,
      code: a.code,
      name: a.name,
      active: a.active,
    }));

  return (
    <>
      <Flash {...sp} />
      <ActivitiesDirectory
        rows={pageRows}
        q={q}
        currentPage={currentPage}
        totalPages={totalPages}
        totalFiltered={totalFiltered}
      />
    </>
  );
}
