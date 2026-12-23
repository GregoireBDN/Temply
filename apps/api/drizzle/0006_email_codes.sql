ALTER TABLE "email_verification_tokens" ADD COLUMN "code_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "email_verification_tokens" ADD COLUMN "code_expires_at" timestamp;--> statement-breakpoint
ALTER TABLE "email_verification_tokens" ADD COLUMN "code_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD COLUMN "code_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD COLUMN "code_expires_at" timestamp;--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD COLUMN "code_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "email_verification_tokens_user_idx" ON "email_verification_tokens" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "password_reset_tokens_user_idx" ON "password_reset_tokens" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_attempts" CHECK ("email_verification_tokens"."code_attempts" between 0 and 5);--> statement-breakpoint
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_code_expires" CHECK (("email_verification_tokens"."code_hash" is null) = ("email_verification_tokens"."code_expires_at" is null));--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_attempts" CHECK ("password_reset_tokens"."code_attempts" between 0 and 5);--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_code_expires" CHECK (("password_reset_tokens"."code_hash" is null) = ("password_reset_tokens"."code_expires_at" is null));