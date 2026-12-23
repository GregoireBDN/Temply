ALTER TABLE "refresh_tokens" ADD COLUMN "revoked_reason" varchar(16);--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD COLUMN "device" varchar(64);--> statement-breakpoint
CREATE INDEX "refresh_tokens_user_idx" ON "refresh_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_family_idx" ON "refresh_tokens" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_parent_idx" ON "refresh_tokens" USING btree ("parent_id");--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_revoked_reason" CHECK ("refresh_tokens"."revoked_reason" in ('rotated', 'superseded', 'reuse', 'ended') and "refresh_tokens"."revoked_at" is not null or "refresh_tokens"."revoked_reason" is null);