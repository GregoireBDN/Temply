-- The role every query of the API runs as (src/database/app-role.ts). It owns
-- no table and cannot bypass row-level security, so the owner policies apply to
-- it. No password: the account of DATABASE_URL takes it when it connects.
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'temply_app') THEN
		CREATE ROLE temply_app NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
	END IF;
END $$;--> statement-breakpoint
GRANT temply_app TO CURRENT_USER;--> statement-breakpoint
-- Rows only, on the tables of today and on those of later migrations.
GRANT USAGE ON SCHEMA public TO temply_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO temply_app;--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO temply_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO temply_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO temply_app;--> statement-breakpoint
-- The user of the current transaction, set by DatabaseService.asOwner. Null
-- outside a request: no private row is visible, and none can be written.
CREATE FUNCTION app_user_id() RETURNS uuid LANGUAGE sql STABLE
	RETURN nullif(current_setting('app.user_id', true), '')::uuid;--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid DEFAULT app_user_id() NOT NULL,
	"text" varchar(2000) NOT NULL,
	CONSTRAINT "notes_text_not_empty" CHECK ("notes"."text" <> '')
);
--> statement-breakpoint
ALTER TABLE "notes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notes_user_idx" ON "notes" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE POLICY "notes_owner" ON "notes" AS PERMISSIVE FOR ALL TO public USING (user_id = (select app_user_id())) WITH CHECK (user_id = (select app_user_id()));