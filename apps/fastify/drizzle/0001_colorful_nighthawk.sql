CREATE TABLE "allergen" (
	"id" smallint PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "allergen_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "app_user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"timezone" text DEFAULT 'Europe/Warsaw' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "diet_type" (
	"id" smallint PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "diet_type_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "ingredient" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"kcal_per_100g" numeric(6, 2),
	"notes" text,
	CONSTRAINT "ingredient_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "ingredient_allergen" (
	"ingredient_id" uuid NOT NULL,
	"allergen_id" smallint NOT NULL,
	CONSTRAINT "ingredient_allergen_ingredient_id_allergen_id_pk" PRIMARY KEY("ingredient_id","allergen_id")
);
--> statement-breakpoint
CREATE TABLE "meal_plan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meal_plan_day" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"day_date" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meal_plan_meal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_day_id" uuid NOT NULL,
	"meal_type_id" smallint NOT NULL,
	"recipe_id" uuid NOT NULL,
	"planned_kcal" integer
);
--> statement-breakpoint
CREATE TABLE "meal_type" (
	"id" smallint PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"display_name" text NOT NULL,
	"sort_order" smallint NOT NULL,
	CONSTRAINT "meal_type_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "recipe" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"total_kcal" integer,
	"servings" numeric(4, 1),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_diet_type" (
	"recipe_id" uuid NOT NULL,
	"diet_type_id" smallint NOT NULL,
	CONSTRAINT "recipe_diet_type_recipe_id_diet_type_id_pk" PRIMARY KEY("recipe_id","diet_type_id")
);
--> statement-breakpoint
CREATE TABLE "recipe_ingredient" (
	"recipe_id" uuid NOT NULL,
	"ingredient_id" uuid NOT NULL,
	"quantity" numeric(10, 2) NOT NULL,
	"unit" text NOT NULL,
	"notes" text,
	CONSTRAINT "recipe_ingredient_recipe_id_ingredient_id_pk" PRIMARY KEY("recipe_id","ingredient_id")
);
--> statement-breakpoint
CREATE TABLE "recipe_instruction" (
	"recipe_id" uuid NOT NULL,
	"step_no" integer NOT NULL,
	"text" text NOT NULL,
	CONSTRAINT "recipe_instruction_recipe_id_step_no_pk" PRIMARY KEY("recipe_id","step_no")
);
--> statement-breakpoint
CREATE TABLE "user_allergen" (
	"user_id" uuid NOT NULL,
	"allergen_id" smallint NOT NULL,
	CONSTRAINT "user_allergen_user_id_allergen_id_pk" PRIMARY KEY("user_id","allergen_id")
);
--> statement-breakpoint
CREATE TABLE "user_diet_type" (
	"user_id" uuid NOT NULL,
	"diet_type_id" smallint NOT NULL,
	CONSTRAINT "user_diet_type_user_id_diet_type_id_pk" PRIMARY KEY("user_id","diet_type_id")
);
--> statement-breakpoint
CREATE TABLE "user_dislike_ingredient" (
	"user_id" uuid NOT NULL,
	"ingredient_id" uuid NOT NULL,
	"context_meal_type" smallint,
	CONSTRAINT "user_dislike_ingredient_user_id_ingredient_id_context_meal_type_pk" PRIMARY KEY("user_id","ingredient_id","context_meal_type")
);
--> statement-breakpoint
CREATE TABLE "user_dislike_text" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"text" text NOT NULL,
	"context_meal_type" smallint
);
--> statement-breakpoint
CREATE TABLE "user_like_ingredient" (
	"user_id" uuid NOT NULL,
	"ingredient_id" uuid NOT NULL,
	"context_meal_type" smallint,
	CONSTRAINT "user_like_ingredient_user_id_ingredient_id_context_meal_type_pk" PRIMARY KEY("user_id","ingredient_id","context_meal_type")
);
--> statement-breakpoint
CREATE TABLE "user_like_text" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"text" text NOT NULL,
	"context_meal_type" smallint
);
--> statement-breakpoint
CREATE TABLE "user_meal_preference" (
	"user_id" uuid NOT NULL,
	"meal_type_id" smallint NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	CONSTRAINT "user_meal_preference_user_id_meal_type_id_pk" PRIMARY KEY("user_id","meal_type_id")
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"kcal_target" integer,
	"notes" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ingredient_allergen" ADD CONSTRAINT "ingredient_allergen_ingredient_id_ingredient_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingredient_allergen" ADD CONSTRAINT "ingredient_allergen_allergen_id_allergen_id_fk" FOREIGN KEY ("allergen_id") REFERENCES "public"."allergen"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan" ADD CONSTRAINT "meal_plan_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_day" ADD CONSTRAINT "meal_plan_day_plan_id_meal_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."meal_plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_meal" ADD CONSTRAINT "meal_plan_meal_plan_day_id_meal_plan_day_id_fk" FOREIGN KEY ("plan_day_id") REFERENCES "public"."meal_plan_day"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_meal" ADD CONSTRAINT "meal_plan_meal_meal_type_id_meal_type_id_fk" FOREIGN KEY ("meal_type_id") REFERENCES "public"."meal_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_meal" ADD CONSTRAINT "meal_plan_meal_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_diet_type" ADD CONSTRAINT "recipe_diet_type_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_diet_type" ADD CONSTRAINT "recipe_diet_type_diet_type_id_diet_type_id_fk" FOREIGN KEY ("diet_type_id") REFERENCES "public"."diet_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_ingredient_id_ingredient_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredient"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_instruction" ADD CONSTRAINT "recipe_instruction_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_allergen" ADD CONSTRAINT "user_allergen_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_allergen" ADD CONSTRAINT "user_allergen_allergen_id_allergen_id_fk" FOREIGN KEY ("allergen_id") REFERENCES "public"."allergen"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_diet_type" ADD CONSTRAINT "user_diet_type_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_diet_type" ADD CONSTRAINT "user_diet_type_diet_type_id_diet_type_id_fk" FOREIGN KEY ("diet_type_id") REFERENCES "public"."diet_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_dislike_ingredient" ADD CONSTRAINT "user_dislike_ingredient_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_dislike_ingredient" ADD CONSTRAINT "user_dislike_ingredient_ingredient_id_ingredient_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredient"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_dislike_ingredient" ADD CONSTRAINT "user_dislike_ingredient_context_meal_type_meal_type_id_fk" FOREIGN KEY ("context_meal_type") REFERENCES "public"."meal_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_dislike_text" ADD CONSTRAINT "user_dislike_text_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_dislike_text" ADD CONSTRAINT "user_dislike_text_context_meal_type_meal_type_id_fk" FOREIGN KEY ("context_meal_type") REFERENCES "public"."meal_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_like_ingredient" ADD CONSTRAINT "user_like_ingredient_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_like_ingredient" ADD CONSTRAINT "user_like_ingredient_ingredient_id_ingredient_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredient"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_like_ingredient" ADD CONSTRAINT "user_like_ingredient_context_meal_type_meal_type_id_fk" FOREIGN KEY ("context_meal_type") REFERENCES "public"."meal_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_like_text" ADD CONSTRAINT "user_like_text_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_like_text" ADD CONSTRAINT "user_like_text_context_meal_type_meal_type_id_fk" FOREIGN KEY ("context_meal_type") REFERENCES "public"."meal_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_meal_preference" ADD CONSTRAINT "user_meal_preference_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_meal_preference" ADD CONSTRAINT "user_meal_preference_meal_type_id_meal_type_id_fk" FOREIGN KEY ("meal_type_id") REFERENCES "public"."meal_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_ingredient_name" ON "ingredient" USING btree ("name");--> statement-breakpoint
CREATE INDEX "idx_plan_by_user" ON "meal_plan" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_plan_day_unique" ON "meal_plan_day" USING btree ("plan_id","day_date");--> statement-breakpoint
CREATE INDEX "idx_plan_day_by_date" ON "meal_plan_day" USING btree ("day_date");--> statement-breakpoint
CREATE INDEX "idx_meal_plan_meal_unique" ON "meal_plan_meal" USING btree ("plan_day_id","meal_type_id");--> statement-breakpoint
CREATE INDEX "idx_recipe_name" ON "recipe" USING btree ("name");--> statement-breakpoint
CREATE INDEX "idx_user_meal_pref_enabled" ON "user_meal_preference" USING btree ("user_id") WHERE "user_meal_preference"."enabled" = true;