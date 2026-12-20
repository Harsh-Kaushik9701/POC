CREATE TABLE IF NOT EXISTS "employee_activity_rates" (
  "id" uuid PRIMARY KEY NOT NULL,
  "employee_id" uuid NOT NULL REFERENCES "employees"("id") ON DELETE CASCADE,
  "amount_type" text NOT NULL,
  "unit" text NOT NULL DEFAULT 'hourly',
  "rate_cents" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
