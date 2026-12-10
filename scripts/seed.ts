/**
 * Initial database setup seed.
 * Creates only baseline organisation, site, departments, shift pattern, reference codes,
 * and the initial Admin user — no dummy employees, clients, jobs, or punch history.
 */
import "dotenv/config";
import { db, sqlClient, t } from "../src/db";
import { hashPassword } from "../src/lib/password";

async function main() {
  const existing = await db.select().from(t.organisation).limit(1);
  if (existing.length) {
    console.log("Database already initialized. Run `npm run db:reset` to re-initialize.");
    await sqlClient.end();
    return;
  }

  await db.insert(t.organisation).values({
    name: "Akaal Semi-Trailers",
    tradingName: "Akaal Semi-Trailers",
    abn: null,
    address: "45 Suscatand Street, Rocklea QLD 4106",
    timezone: "Australia/Brisbane",
    currency: "AUD",
  });

  const [site] = await db
    .insert(t.sites)
    .values({
      name: "Rocklea Workshop",
      code: "ROC",
      address: "45 Suscatand Street, Rocklea QLD 4106",
      timezone: "Australia/Brisbane",
    })
    .returning();

  await db.insert(t.departments).values([
    { siteId: site.id, name: "Fabrication" },
    { siteId: site.id, name: "Paint & Finish" },
    { siteId: site.id, name: "Fit-out & Electrical" },
    { siteId: site.id, name: "Yard" },
  ]);

  await db.insert(t.workPatterns).values({
    name: "Day shift 7:00 am – 3:30 pm",
    startMin: 420,
    endMin: 930,
    days: [1, 2, 3, 4, 5],
    ordinaryMin: 480,
    graceMin: 5,
  });

  await db.insert(t.policies).values({});

  await db.insert(t.activityTypes).values([
    { code: "FAB", name: "Fabrication", colour: "#2e8752" },
    { code: "WELD", name: "Welding", colour: "#c47f10" },
    { code: "PAINT", name: "Blasting & painting", colour: "#3a6ebd" },
    { code: "FIT", name: "Fitting & assembly", colour: "#7a5cc2" },
    { code: "HYD", name: "Air, brakes & hydraulics", colour: "#0f8a8a" },
    { code: "ELEC", name: "Auto electrical", colour: "#b8452e" },
    { code: "QC", name: "Inspection & QA", colour: "#5b6b7c" },
  ]);

  const adminEmail = (process.env.ADMIN_SEED_EMAIL || "admin@akaal.example.com.au").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || "Admin123!";

  await db.insert(t.users).values({
    name: "System Admin",
    email: adminEmail,
    passwordHash: hashPassword(adminPassword),
    role: "admin",
    status: "active",
    title: "Administrator",
  });

  await db.insert(t.auditLog).values({
    actorUserId: null,
    action: "seed",
    entity: "database",
    detail: { mode: "clean", adminEmail },
  });

  console.log(`Database initialized. Admin login: ${adminEmail} at /admin`);
  await sqlClient.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
