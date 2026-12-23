CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"key" varchar(64) NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"last_at" timestamp NOT NULL,
	CONSTRAINT "attempts_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "confirmation_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(255) NOT NULL,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp,
	"code_hash" varchar(64),
	"code_expires_at" timestamp,
	"code_attempts" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "confirmation_tokens_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "confirmation_tokens_attempts" CHECK ("confirmation_tokens"."code_attempts" between 0 and 5),
	CONSTRAINT "confirmation_tokens_code_expires" CHECK (("confirmation_tokens"."code_hash" is null) = ("confirmation_tokens"."code_expires_at" is null))
);
--> statement-breakpoint
CREATE TABLE "recovery_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"code_hash" varchar(64) NOT NULL,
	"used_at" timestamp,
	CONSTRAINT "recovery_codes_user_id_code_hash_unique" UNIQUE("user_id","code_hash")
);
--> statement-breakpoint
CREATE TABLE "totp_factors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"secret" text NOT NULL,
	"confirmed_at" timestamp,
	"last_used_step" bigint,
	CONSTRAINT "totp_factors_used_once_confirmed" CHECK (("totp_factors"."confirmed_at" is null) = ("totp_factors"."last_used_step" is null))
);
--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD COLUMN "confirmed_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "confirmation_tokens" ADD CONSTRAINT "confirmation_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recovery_codes" ADD CONSTRAINT "recovery_codes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "totp_factors" ADD CONSTRAINT "totp_factors_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_last_at_idx" ON "attempts" USING btree ("last_at");--> statement-breakpoint
CREATE INDEX "confirmation_tokens_user_idx" ON "confirmation_tokens" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "totp_factors_one_confirmed" ON "totp_factors" USING btree ("user_id") WHERE "totp_factors"."confirmed_at" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "totp_factors_one_pending" ON "totp_factors" USING btree ("user_id") WHERE "totp_factors"."confirmed_at" is null;