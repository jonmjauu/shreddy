CREATE TABLE "pantry_items" (
	"id" varchar(36) NOT NULL,
	"user_id" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"grams" double precision,
	"food_id" varchar(36),
	"expires_on" varchar(10),
	"added_at" varchar(32) NOT NULL,
	CONSTRAINT "pantry_items_user_id_id_pk" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE INDEX "pantry_items_expires_on_idx" ON "pantry_items" USING btree ("user_id","expires_on");