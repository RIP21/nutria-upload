CREATE TABLE "grocery_store" (
	"id" smallint PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"search_url_pattern" text NOT NULL,
	CONSTRAINT "grocery_store_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "grocery_store_id" smallint;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_grocery_store_id_grocery_store_id_fk" FOREIGN KEY ("grocery_store_id") REFERENCES "public"."grocery_store"("id") ON DELETE no action ON UPDATE no action;