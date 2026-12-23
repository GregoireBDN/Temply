CREATE TABLE "notification_queue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid DEFAULT app_user_id() NOT NULL,
	"kind" varchar(40) NOT NULL,
	"title" varchar(80) NOT NULL,
	"body" varchar(200),
	"url" varchar(200) NOT NULL,
	"deliver_after" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_queue_title_not_empty" CHECK ("notification_queue"."title" <> ''),
	CONSTRAINT "notification_queue_url_path" CHECK ("notification_queue"."url" ~ '^/([^/\\]|$)')
);
--> statement-breakpoint
ALTER TABLE "notification_queue" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notification_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid DEFAULT app_user_id() NOT NULL,
	"kind" varchar(40) NOT NULL,
	"push" boolean NOT NULL,
	"email" boolean NOT NULL,
	CONSTRAINT "notification_settings_kind_unique" UNIQUE("user_id","kind"),
	CONSTRAINT "notification_settings_security_email" CHECK ("notification_settings"."kind" <> 'account_security' or "notification_settings"."email")
);
--> statement-breakpoint
ALTER TABLE "notification_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "push_devices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid DEFAULT app_user_id() NOT NULL,
	"session_id" uuid NOT NULL,
	"address" text NOT NULL,
	"p256dh" varchar(200),
	"auth" varchar(64),
	CONSTRAINT "push_devices_session_id_unique" UNIQUE("session_id"),
	CONSTRAINT "push_devices_address_unique" UNIQUE("address"),
	CONSTRAINT "push_devices_address" CHECK (char_length("push_devices"."address") <= 2048 and case when "push_devices"."p256dh" is null then "push_devices"."address" like 'ExponentPushToken[%]' else "push_devices"."address" like 'https://%' end),
	CONSTRAINT "push_devices_keys" CHECK (("push_devices"."p256dh" is null) = ("push_devices"."auth" is null))
);
--> statement-breakpoint
ALTER TABLE "push_devices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "quiet_hours" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid DEFAULT app_user_id() NOT NULL,
	"enabled" boolean NOT NULL,
	"start_minute" smallint NOT NULL,
	"end_minute" smallint NOT NULL,
	"time_zone" varchar(64) NOT NULL,
	CONSTRAINT "quiet_hours_user_unique" UNIQUE("user_id"),
	CONSTRAINT "quiet_hours_minutes" CHECK ("quiet_hours"."start_minute" between 0 and 1439 and "quiet_hours"."end_minute" between 0 and 1439 and "quiet_hours"."start_minute" <> "quiet_hours"."end_minute")
);
--> statement-breakpoint
ALTER TABLE "quiet_hours" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification_queue" ADD CONSTRAINT "notification_queue_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_settings" ADD CONSTRAINT "notification_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiet_hours" ADD CONSTRAINT "quiet_hours_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_queue_user_idx" ON "notification_queue" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "notification_queue_due_idx" ON "notification_queue" USING btree ("deliver_after");--> statement-breakpoint
CREATE INDEX "push_devices_user_idx" ON "push_devices" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "notification_queue_owner" ON "notification_queue" AS PERMISSIVE FOR ALL TO public USING (user_id = (select app_user_id())) WITH CHECK (user_id = (select app_user_id()));--> statement-breakpoint
CREATE POLICY "notification_settings_owner" ON "notification_settings" AS PERMISSIVE FOR ALL TO public USING (user_id = (select app_user_id())) WITH CHECK (user_id = (select app_user_id()));--> statement-breakpoint
CREATE POLICY "push_devices_owner" ON "push_devices" AS PERMISSIVE FOR ALL TO public USING (user_id = (select app_user_id())) WITH CHECK (user_id = (select app_user_id()));--> statement-breakpoint
CREATE POLICY "quiet_hours_owner" ON "quiet_hours" AS PERMISSIVE FOR ALL TO public USING (user_id = (select app_user_id())) WITH CHECK (user_id = (select app_user_id()));--> statement-breakpoint
-- Who has something to send: the sender runs outside any user, so it sees no
-- row by itself. It learns ids only, then reads as each of them.
CREATE FUNCTION notification_due_owners(at timestamptz) RETURNS SETOF uuid
	LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
	AS $$ SELECT DISTINCT user_id FROM public.notification_queue WHERE deliver_after <= at LIMIT 100 $$;--> statement-breakpoint
-- A phone or a browser belongs to the last account signed in on it: the row an
-- earlier account left there goes, though nobody else may see it.
CREATE FUNCTION push_devices_take_address() RETURNS trigger
	LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
	AS $$ BEGIN
		DELETE FROM public.push_devices WHERE address = NEW.address;
		RETURN NEW;
	END $$;--> statement-breakpoint
CREATE TRIGGER push_devices_take_address BEFORE INSERT ON "push_devices"
	FOR EACH ROW EXECUTE FUNCTION push_devices_take_address();
