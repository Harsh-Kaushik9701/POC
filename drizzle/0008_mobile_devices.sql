CREATE TABLE IF NOT EXISTS "mobile_users" (
  "id" uuid PRIMARY KEY NOT NULL,
  "site_id" uuid NOT NULL REFERENCES "sites"("id"),
  "email" text NOT NULL UNIQUE,
  "password_hash" text NOT NULL,
  "name" text NOT NULL,
  "timezone" text NOT NULL DEFAULT 'Australia/Brisbane',
  "department_code" text,
  "allow_add_projects" boolean NOT NULL DEFAULT false,
  "gps_mode" text NOT NULL DEFAULT 'global',
  "crew_setting" text NOT NULL DEFAULT 'self',
  "works_setting" text NOT NULL DEFAULT 'all',
  "activity_setting" text NOT NULL DEFAULT 'all',
  "locktag_required" boolean NOT NULL DEFAULT false,
  "can_clock_everyone_out" boolean NOT NULL DEFAULT false,
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
