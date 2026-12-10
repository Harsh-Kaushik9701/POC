import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { apiUser } from "@/lib/session";
import { audit } from "@/server/audit";

const UpdateEmployeeApiSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  code: z.string().trim().min(1).max(32).optional(),
  email: z.string().trim().email().nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  departmentId: z.string().uuid().nullable().optional(),
  trade: z.string().trim().max(100).optional(),
  employmentType: z.enum(["full_time", "part_time", "casual", "contractor", "apprentice"]).optional(),
  startDate: z.string().nullable().optional(),
  active: z.boolean().optional(),
});

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await apiUser("setup.people");
  if (u instanceof Response) return u;

  const { id } = await ctx.params;
  const [emp] = await db.select().from(t.employees).where(eq(t.employees.id, id)).limit(1);
  if (!emp) return Response.json({ error: "Employee not found" }, { status: 404 });
  return Response.json({ employee: emp });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await apiUser("setup.people");
  if (u instanceof Response) return u;

  const { id } = await ctx.params;
  const [existing] = await db.select().from(t.employees).where(eq(t.employees.id, id)).limit(1);
  if (!existing) return Response.json({ error: "Employee not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = UpdateEmployeeApiSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const d = parsed.data;
  const patch: Record<string, unknown> = {};
  if (d.fullName) {
    const parts = d.fullName.split(/\s+/);
    patch.firstName = parts[0];
    patch.lastName = parts.slice(1).join(" ");
  }
  if (d.code) {
    const code = d.code.toUpperCase();
    const dup = await db
      .select({ id: t.employees.id })
      .from(t.employees)
      .where(and(eq(t.employees.code, code), ne(t.employees.id, id)))
      .limit(1);
    if (dup.length) return Response.json({ error: `Employee ID ${code} is already in use.` }, { status: 409 });
    patch.code = code;
  }
  if (d.email !== undefined) patch.email = d.email ? d.email.toLowerCase() : null;
  if (d.phone !== undefined) patch.phone = d.phone || null;
  if (d.departmentId !== undefined) patch.departmentId = d.departmentId || null;
  if (d.trade !== undefined) patch.trade = d.trade || "General";
  if (d.employmentType !== undefined) patch.employmentType = d.employmentType;
  if (d.startDate !== undefined) patch.startDate = d.startDate || null;
  if (d.active !== undefined) patch.active = d.active;

  const [updated] = await db.update(t.employees).set(patch).where(eq(t.employees.id, id)).returning();
  await audit(u.id, "employee.update", "employee", id, { via: "api", active: updated.active });
  return Response.json({ employee: updated });
}
