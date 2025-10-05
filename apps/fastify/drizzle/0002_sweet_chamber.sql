CREATE TABLE "recipe_allergen" (
	"recipe_id" uuid NOT NULL,
	"allergen_id" smallint NOT NULL,
	CONSTRAINT "recipe_allergen_recipe_id_allergen_id_pk" PRIMARY KEY("recipe_id","allergen_id")
);
--> statement-breakpoint
CREATE TABLE "recipe_meal_type" (
	"recipe_id" uuid NOT NULL,
	"meal_type_id" smallint NOT NULL,
	CONSTRAINT "recipe_meal_type_recipe_id_meal_type_id_pk" PRIMARY KEY("recipe_id","meal_type_id")
);
--> statement-breakpoint
ALTER TABLE "recipe_allergen" ADD CONSTRAINT "recipe_allergen_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_allergen" ADD CONSTRAINT "recipe_allergen_allergen_id_allergen_id_fk" FOREIGN KEY ("allergen_id") REFERENCES "public"."allergen"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_meal_type" ADD CONSTRAINT "recipe_meal_type_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_meal_type" ADD CONSTRAINT "recipe_meal_type_meal_type_id_meal_type_id_fk" FOREIGN KEY ("meal_type_id") REFERENCES "public"."meal_type"("id") ON DELETE no action ON UPDATE no action;