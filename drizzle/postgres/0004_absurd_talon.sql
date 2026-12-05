CREATE TABLE "device_tokens" (
	"id" varchar(36) NOT NULL,
	"user_id" varchar(64) NOT NULL,
	"name" varchar(120) NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"created_at" varchar(32) NOT NULL,
	"last_used_at" varchar(32),
	CONSTRAINT "device_tokens_user_id_id_pk" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE INDEX "device_tokens_token_hash_idx" ON "device_tokens" USING btree ("user_id","token_hash");