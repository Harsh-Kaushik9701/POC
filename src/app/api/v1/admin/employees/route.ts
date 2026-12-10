import { and, eq, ilike, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { apiUser } from "@/lib/session";
import { audit } from "@/server/audit";

const CreateEmployeeApiSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  code: z.string().trim().min(1, "Employee ID is required").max(32),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  trade: z.string().trim().max(100).optional().or(z.literal("")),
  employmentType: z.enum(["full_time", "part_time", "casual", "contractor", "apprentice"]).default("full_time"),
  startDate: z.string().optional().or(z.literal("")),
  payRateDollars: z.number().min(0).optional(),
  active: z.boolean().default(true),
});

export async function GET(req: Request) {
  const u = await apiUser("setup.people");
  if (u instanceof Response) return u;

  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim();
  const dept = (sp.get("dept") ?? "").trim();
  const status = sp.get("status") === "active" || sp.get("status") === "inactive" ? sp.get("status") : "all";
  const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? "10") || 10));

  const filters = [];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.employees.code, pattern), ilike(t.employees.firstName, pattern), ilike(t.employees.lastName, pattern)));
  }
  if (dept) filters.push(eq(t.employees.departmentId, dept));
  if (status === "active") filters.push(eq(t.employees.active, true));
  if (status === "inactive") filters.push(eq(t.employees.active, false));

  const rows = await db
    .select({ e: t.employees, d: t.departments })
    .from(t.employees)
    .leftJoin(t.departments, eq(t.departments.id, t.employees.departmentId))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(t.employees.code);

  const total = rows.length;
  const items = rows.slice((page - 1) * pageSize, page * pageSize).map(({ e, d }) => ({
    id: e.id,
    code: e.code,
    firstName: e.firstName,
    lastName: e.lastName,
    departmentId: e.departmentId,
    departmentName: d?.name ?? null,
    trade: e.trade,
    employmentType: e.employmentType,
    email: e.email,
    phone: e.phone,
    startDate: e.startDate,
    active: e.active,
    createdAt: e.createdAt,
  }));

  return Response.json({ items, total, page, pageSize });
}

export async function POST(req: Request) {
  const u = await apiUser("setup.people");
  if (u instanceof Response) return u;

  const body = await req.json().catch(() => null);
  const parsed = CreateEmployeeApiSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const d = parsed.data;
  const code = d.code.toUpperCase();
  const email = d.email ? d.email.toLowerCase() : null;

  const dupCode = await db.select({ id: t.employees.id }).from(t.employees).where(eq(t.employees.code, code)).limit(1);
  if (dupCode.length) return Response.json({ error: `Employee ID ${code} is already in use.` }, { status: 409 });

  if (email) {
    const dupEmail = await db
      .select({ id: t.employees.id })
      .from(t.employees)
      .where(and(eq(sql`lower(${t.employees.email})`, email), ne(t.employees.code, code)))
      .limit(1);
    if (dupEmail.length) return Response.json({ error: `Email ${email} is already in use.` }, { status: 409 });
  }

  const [site] = await db.select().from(t.sites).limit(1);
  const [pattern] = await db.select().from(t.workPatterns).limit(1);
  const parts = d.fullName.split(/\s+/);
  const payRateCents = d.payRateDollars != null ? Math.round(d.payRateDollars * 100) : 0;

  const [emp] = await db
    .insert(t.employees)
    .values({
      code,
      firstName: parts[0],
      lastName: parts.slice(1).join(" "),
      email,
      phone: d.phone || null,
      departmentId: d.departmentId || null,
      trade: d.trade || "General",
      employmentType: d.employmentType,
      startDate: d.startDate || null,
      payRateCents,
      costRateCents: Math.round(payRateCents * 1.38),
      active: d.active,
      siteId: site.id,
      workPatternId: pattern.id,
      colour: `hsl(${Math.floor(Math.random() * 360)} 45% 38%)`,
    })
    .returning();

  await audit(u.id, "employee.create", "employee", emp.id, { code: emp.code, via: "api" });
  return Response.json({ employee: emp }, { status: 201 });
}
