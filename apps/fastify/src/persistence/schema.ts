import { init } from "@paralleldrive/cuid2"
import { relations, sql } from "drizzle-orm"
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

const cuid = init()

// ============================================================
// AUTH TABLES (existing better-auth tables)
// ============================================================

export const user = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => cuid()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const session = pgTable("session", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => cuid()),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt")
    .notNull()
    .$onUpdate(() => new Date()),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
})

export const account = pgTable("account", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => cuid()),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt")
    .notNull()
    .$onUpdate(() => new Date()),
})

export const verification = pgTable("verification", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => cuid()),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

// ============================================================
// APP USER (separate from auth user for meal planning)
// ============================================================

export const appUser = pgTable("app_user", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(), // CITEXT emulated with text + unique constraint
  fullName: text("full_name").notNull(),
  timezone: text("timezone").notNull().default("Europe/Warsaw"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  isOnboarded: boolean("is_onboarded").notNull().default(false),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
})

// ============================================================
// CONSTANT LISTS
// ============================================================

export const dietType = pgTable("diet_type", {
  id: smallint("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
})

export const allergen = pgTable("allergen", {
  id: smallint("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
})

export const mealType = pgTable("meal_type", {
  id: smallint("id").primaryKey(),
  code: text("code").notNull().unique(),
  displayName: text("display_name").notNull(),
  sortOrder: smallint("sort_order").notNull(),
})

// ============================================================
// INGREDIENT CATALOG
// ============================================================

export const ingredient = pgTable(
  "ingredient",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: text("name").notNull().unique(),
    kcalPer100g: numeric("kcal_per_100g", { precision: 6, scale: 2 }),
    notes: text("notes"),
  },
  (table) => [index("idx_ingredient_name").on(table.name)],
)

export const ingredientAllergen = pgTable(
  "ingredient_allergen",
  {
    ingredientId: uuid("ingredient_id")
      .notNull()
      .references(() => ingredient.id, { onDelete: "cascade" }),
    allergenId: smallint("allergen_id")
      .notNull()
      .references(() => allergen.id),
  },
  (table) => [primaryKey({ columns: [table.ingredientId, table.allergenId] })],
)

// ============================================================
// USER PREFERENCES
// ============================================================

export const groceryStore = pgTable("grocery_store", {
  id: smallint("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  searchUrlPattern: text("search_url_pattern").notNull(),
})

export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => appUser.id, { onDelete: "cascade" }),
  kcalTarget: integer("kcal_target"),
  notes: text("notes"),
  groceryStoreId: smallint("grocery_store_id").references(() => groceryStore.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const userDietType = pgTable(
  "user_diet_type",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => appUser.id, { onDelete: "cascade" }),
    dietTypeId: smallint("diet_type_id")
      .notNull()
      .references(() => dietType.id),
  },
  (table) => [primaryKey({ columns: [table.userId, table.dietTypeId] })],
)

export const userAllergen = pgTable(
  "user_allergen",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => appUser.id, { onDelete: "cascade" }),
    allergenId: smallint("allergen_id")
      .notNull()
      .references(() => allergen.id),
  },
  (table) => [primaryKey({ columns: [table.userId, table.allergenId] })],
)

export const userMealPreference = pgTable(
  "user_meal_preference",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => appUser.id, { onDelete: "cascade" }),
    mealTypeId: smallint("meal_type_id")
      .notNull()
      .references(() => mealType.id),
    enabled: boolean("enabled").notNull().default(true),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.mealTypeId] }),
    index("idx_user_meal_pref_enabled")
      .on(table.userId)
      .where(sql`${table.enabled} = true`),
  ],
)

export const userLikeIngredient = pgTable(
  "user_like_ingredient",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => appUser.id, { onDelete: "cascade" }),
    ingredientId: uuid("ingredient_id")
      .notNull()
      .references(() => ingredient.id),
    contextMealType: smallint("context_meal_type").references(() => mealType.id),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.ingredientId, table.contextMealType] }),
  ],
)

export const userDislikeIngredient = pgTable(
  "user_dislike_ingredient",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => appUser.id, { onDelete: "cascade" }),
    ingredientId: uuid("ingredient_id")
      .notNull()
      .references(() => ingredient.id),
    contextMealType: smallint("context_meal_type").references(() => mealType.id),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.ingredientId, table.contextMealType] }),
  ],
)

export const userLikeText = pgTable("user_like_text", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUser.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  contextMealType: smallint("context_meal_type").references(() => mealType.id),
})

export const userDislikeText = pgTable("user_dislike_text", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUser.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  contextMealType: smallint("context_meal_type").references(() => mealType.id),
})

// ============================================================
// RECIPES
// ============================================================

export const recipe = pgTable(
  "recipe",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: text("name").notNull(),
    description: text("description"),
    totalKcal: integer("total_kcal"),
    servings: numeric("servings", { precision: 4, scale: 1 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_recipe_name").on(table.name)],
)

export const recipeDietType = pgTable(
  "recipe_diet_type",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    dietTypeId: smallint("diet_type_id")
      .notNull()
      .references(() => dietType.id),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.dietTypeId] })],
)

export const recipeIngredient = pgTable(
  "recipe_ingredient",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    ingredientId: uuid("ingredient_id")
      .notNull()
      .references(() => ingredient.id),
    quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull(),
    unit: text("unit").notNull(),
    searchQuery: text("search_query"),
    notes: text("notes"),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.ingredientId] })],
)

export const recipeInstruction = pgTable(
  "recipe_instruction",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    stepNo: integer("step_no").notNull(),
    text: text("text").notNull(),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.stepNo] })],
)

export const recipeAllergen = pgTable(
  "recipe_allergen",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    allergenId: smallint("allergen_id")
      .notNull()
      .references(() => allergen.id),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.allergenId] })],
)

export const recipeMealType = pgTable(
  "recipe_meal_type",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    mealTypeId: smallint("meal_type_id")
      .notNull()
      .references(() => mealType.id),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.mealTypeId] })],
)

// ============================================================
// MEAL PLANS
// ============================================================

export const mealPlan = pgTable(
  "meal_plan",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: uuid("user_id")
      .notNull()
      .references(() => appUser.id, { onDelete: "cascade" }),
    name: text("name"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_plan_by_user").on(table.userId, table.createdAt)],
)

export const mealPlanDay = pgTable(
  "meal_plan_day",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    planId: uuid("plan_id")
      .notNull()
      .references(() => mealPlan.id, { onDelete: "cascade" }),
    dayDate: date("day_date").notNull(),
  },
  (table) => [
    index("idx_plan_day_unique").on(table.planId, table.dayDate),
    index("idx_plan_day_by_date").on(table.dayDate),
  ],
)

export const mealPlanMeal = pgTable(
  "meal_plan_meal",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    planDayId: uuid("plan_day_id")
      .notNull()
      .references(() => mealPlanDay.id, { onDelete: "cascade" }),
    mealTypeId: smallint("meal_type_id")
      .notNull()
      .references(() => mealType.id),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id),
    plannedKcal: integer("planned_kcal"),
  },
  (table) => [index("idx_meal_plan_meal_unique").on(table.planDayId, table.mealTypeId)],
)

// ============================================================
// RELATIONS (for Drizzle queries)
// ============================================================

export const appUserRelations = relations(appUser, ({ one, many }) => ({
  authUser: one(user, {
    fields: [appUser.userId],
    references: [user.id],
  }),
  preferences: one(userPreferences),
  dietTypes: many(userDietType),
  allergens: many(userAllergen),
  mealPreferences: many(userMealPreference),
  likedIngredients: many(userLikeIngredient),
  dislikedIngredients: many(userDislikeIngredient),
  likedTexts: many(userLikeText),
  dislikedTexts: many(userDislikeText),
  mealPlans: many(mealPlan),
}))

export const ingredientRelations = relations(ingredient, ({ many }) => ({
  allergens: many(ingredientAllergen),
  recipeIngredients: many(recipeIngredient),
}))

export const recipeRelations = relations(recipe, ({ many }) => ({
  dietTypes: many(recipeDietType),
  allergens: many(recipeAllergen),
  ingredients: many(recipeIngredient),
  instructions: many(recipeInstruction),
  mealPlanMeals: many(mealPlanMeal),
  mealTypes: many(recipeMealType),
}))

export const mealPlanRelations = relations(mealPlan, ({ one, many }) => ({
  user: one(appUser, {
    fields: [mealPlan.userId],
    references: [appUser.id],
  }),
  days: many(mealPlanDay),
}))

export const mealPlanDayRelations = relations(mealPlanDay, ({ one, many }) => ({
  plan: one(mealPlan, {
    fields: [mealPlanDay.planId],
    references: [mealPlan.id],
  }),
  meals: many(mealPlanMeal),
}))

export const mealPlanMealRelations = relations(mealPlanMeal, ({ one }) => ({
  planDay: one(mealPlanDay, {
    fields: [mealPlanMeal.planDayId],
    references: [mealPlanDay.id],
  }),
  mealType: one(mealType, {
    fields: [mealPlanMeal.mealTypeId],
    references: [mealType.id],
  }),
  recipe: one(recipe, {
    fields: [mealPlanMeal.recipeId],
    references: [recipe.id],
  }),
}))
