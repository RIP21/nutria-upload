# Database Schema Documentation

## Overview

This database schema supports a meal planning application with the following features:

- User preferences (diet types, allergens, meal preferences)
- Ingredient catalog with allergen tracking
- Recipe management with step-by-step instructions
- Meal plan generation (async-friendly, day-by-day)
- User likes/dislikes (ingredient-based and free-text)

## Technology Stack

- **ORM**: Drizzle ORM v0.44.6
- **Database**: PostgreSQL 16.1
- **Driver**: postgres.js
- **ID Strategy**: UUIDs (via `gen_random_uuid()`)
- **Migration Tool**: Drizzle Kit

## Table Structure

### Auth Tables (Better Auth)

#### `user`

- Core authentication user table
- Uses CUID for IDs
- Stores email, name, verification status

#### `session`

- User sessions with expiration
- Tracks IP address and user agent

#### `account`

- OAuth provider accounts
- Links to users with cascade delete

#### `verification`

- Email verification tokens
- Time-limited verification values

### App Tables

#### `app_user`

- Application-specific user profile
- Separate from auth user for meal planning
- Columns:
  - `id` (UUID, PK)
  - `email` (TEXT, unique)
  - `full_name` (TEXT)
  - `timezone` (TEXT, default: "Europe/Warsaw")
  - `created_at` (TIMESTAMPTZ)

### Constant Lists

#### `diet_type`

- Supported diet patterns
- Smallint IDs for app logic
- Pre-seeded with: Balanced, Keto, Vegan, Vegetarian, Low FODMAP, High Protein

#### `allergen`

- Allergens and intolerances
- Pre-seeded with: Gluten, Lactose, Milk, Soy, Nuts, Peanuts, Eggs, Fish, Shellfish, Sesame

#### `meal_type`

- Meal slots/checkboxes
- Pre-seeded with: Breakfast, Second Breakfast, Lunch, Afternoon Snack, Dinner
- Includes `sort_order` for UI ordering

### Ingredient Catalog

#### `ingredient`

- Canonical ingredient list
- Columns:
  - `id` (UUID, PK)
  - `name` (TEXT, unique)
  - `kcal_per_100g` (NUMERIC(6,2))
  - `notes` (TEXT)
- Indexed on name

#### `ingredient_allergen`

- Maps ingredients to allergens they contain
- Composite PK: (ingredient_id, allergen_id)

### User Preferences

#### `user_preferences`

- Core nutrition preferences per user
- Columns:
  - `user_id` (UUID, PK, FK to app_user)
  - `kcal_target` (INTEGER)
  - `notes` (TEXT) - free-form generation guidance
  - `updated_at` (TIMESTAMPTZ)

#### `user_diet_type`

- Many-to-many: users to diet types
- Allows multiple diets per user

#### `user_allergen`

- Many-to-many: users to allergens
- Tracks user intolerances

#### `user_meal_preference`

- Enables/disables meal slots per user
- Includes `enabled` boolean flag
- Indexed on (user_id) WHERE enabled

#### `user_like_ingredient` / `user_dislike_ingredient`

- Ingredient-level preferences
- Optional `context_meal_type` for meal-specific likes (e.g., "sweet at breakfast")
- Composite PK: (user_id, ingredient_id, context_meal_type)

#### `user_like_text` / `user_dislike_text`

- Free-text preferences
- Examples: "I like sweet things for breakfast", "Don't like spicy food"
- Optional `context_meal_type` for context

### Recipes

#### `recipe`

- Recipe metadata
- Columns:
  - `id` (UUID, PK)
  - `name` (TEXT)
  - `description` (TEXT)
  - `total_kcal` (INTEGER)
  - `servings` (NUMERIC(4,1))
  - `created_at` (TIMESTAMPTZ)
- Indexed on name

#### `recipe_diet_type`

- Many-to-many: recipes to compatible diet types

#### `recipe_ingredient`

- Recipe line items
- Columns:
  - `recipe_id` (UUID, FK)
  - `ingredient_id` (UUID, FK)
  - `quantity` (NUMERIC(10,2))
  - `unit` (TEXT) - e.g., g, ml, pcs
  - `notes` (TEXT)
- Composite PK: (recipe_id, ingredient_id)

#### `recipe_instruction`

- Step-by-step cooking instructions
- Columns:
  - `recipe_id` (UUID, FK)
  - `step_no` (INTEGER)
  - `text` (TEXT)
- Composite PK: (recipe_id, step_no)

### Meal Plans

#### `meal_plan`

- Groups multiple days for a user
- Columns:
  - `id` (UUID, PK)
  - `user_id` (UUID, FK to app_user)
  - `name` (TEXT) - optional label
  - `created_at` (TIMESTAMPTZ)
- Indexed on (user_id, created_at)

#### `meal_plan_day`

- Single calendar day within a plan
- Columns:
  - `id` (UUID, PK)
  - `plan_id` (UUID, FK to meal_plan)
  - `day_date` (DATE)
- Unique constraint on (plan_id, day_date)
- Indexed on day_date

#### `meal_plan_meal`

- Concrete meal assignment (slot + recipe)
- Columns:
  - `id` (UUID, PK)
  - `plan_day_id` (UUID, FK to meal_plan_day)
  - `meal_type_id` (SMALLINT, FK to meal_type)
  - `recipe_id` (UUID, FK to recipe)
  - `planned_kcal` (INTEGER) - optional override
- Unique constraint on (plan_day_id, meal_type_id)

## Relationships

The schema uses Drizzle's relations API for type-safe queries:

- `app_user` → many preferences, diet types, allergens, meal preferences, likes/dislikes, meal plans
- `ingredient` → many allergens, recipe ingredients
- `recipe` → many diet types, ingredients, instructions, meal plan meals
- `meal_plan` → one user, many days
- `meal_plan_day` → one plan, many meals
- `meal_plan_meal` → one plan day, one meal type, one recipe

## Indexes

- `idx_ingredient_name` - Fast ingredient lookup
- `idx_user_meal_pref_enabled` - Enabled meal preferences per user
- `idx_plan_by_user` - User's plans ordered by creation date
- `idx_plan_day_by_date` - Plans by date
- `idx_recipe_name` - Recipe name search
- `idx_plan_day_unique` - Unique plan date constraint
- `idx_meal_plan_meal_unique` - Unique meal per day/type

## Scripts

### Migration Scripts

```bash
# Generate migration from schema
pnpm db:generate

# Run migrations
pnpm db:migrate

# Seed constant data (diet types, allergens, meal types)
pnpm db:seed
```

### Development Workflow

```bash
# 1. Start infrastructure
pnpm dev:infra

# 2. Run migrations (first time or after schema changes)
pnpm db:migrate

# 3. Seed constants (first time only)
pnpm db:seed

# 4. Start server
pnpm run
```

## Seeded Constants

### Diet Types (6)

1. Balanced
2. Ketogenic
3. Vegan
4. Vegetarian
5. Low FODMAP
6. High Protein

### Allergens (10)

1. Gluten
2. Lactose
3. Milk (Dairy)
4. Soy
5. Tree Nuts
6. Peanuts
7. Eggs
8. Fish
9. Shellfish
10. Sesame

### Meal Types (5)

1. Breakfast (sort: 10)
2. Second Breakfast (sort: 20)
3. Lunch (sort: 30)
4. Afternoon Snack (sort: 40)
5. Dinner (sort: 50)

## Design Decisions

### UUID vs CUID

- Auth tables use CUID (better-auth requirement)
- App tables use UUIDs (PostgreSQL native, better for distributed systems)

### Separate app_user Table

- Allows auth user and app user to have different lifecycles
- Auth user can exist without meal planning profile
- Easier to extend app-specific fields without touching auth schema

### Smallint for Constants

- Reduces storage and improves join performance
- Stable IDs for application logic
- Human-readable codes for API/UI

### Optional context_meal_type

- Allows global and meal-specific preferences
- Example: "I like sweet things for breakfast" vs "I like strawberries"
- NULL means "applies to all meals"

### Composite Primary Keys

- Many-to-many tables use composite PKs instead of surrogate IDs
- Prevents duplicate entries
- Improves query performance

### Day-by-Day Plan Generation

- `meal_plan_day` allows async generation
- Generate one day at a time (better UX for slow AI generation)
- User can start using plan before it's fully generated

## Future Enhancements

Consider adding:

- Full-text search on recipes (PostgreSQL `tsvector`)
- Recipe ratings and favorites
- Shopping list generation
- Nutrition tracking (macros, micros)
- Recipe scaling/portion adjustment
- Meal prep scheduling
- Social features (sharing recipes/plans)
