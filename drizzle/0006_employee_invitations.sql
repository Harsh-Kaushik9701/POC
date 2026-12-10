ALTER TABLE "users" ADD COLUMN "status" text NOT NULL DEFAULT 'active';

CREATE UNIQUE INDEX IF NOT EXISTS "employees_email_uq" ON "employees" (lower("email")) WHERE "email" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "employee_invitations" (
  "id" uuid PRIMARY KEY NOT NULL,
  "employee_id" uuid NOT NULL REFERENCES "employees"("id") ON DELETE CASCADE,
  "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "email" text NOT NULL,
  "token_hash" text NOT NULL UNIQUE,
  "status" text NOT NULL DEFAULT 'pending',
  "expires_at" timestamp with time zone NOT NULL,
  "accepted_at" timestamp with time zone,
  "invited_by_user_id" uuid REFERENCES "users"("id"),
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
