# Meal Planning API Endpoints

This document describes the REST API endpoints for the meal planning frontend forms.

## Chatbot Endpoints

### POST /api/chat

Send a message to the AI chatbot and receive a complete response.

**Body:**

```json
{
  "messages": [
    {
      "role": "user",
      "content": "What is a healthy breakfast?"
    }
  ],
  "enableTools": true
}
```

**Fields:**

- `messages` (array, required): Array of message objects with `role` and `content`
  - `role` (string, required): One of `"user"`, `"assistant"`, or `"system"`
  - `content` (string, required): Message content
- `enableTools` (boolean, optional, default: true): Enable function calling for form filling

**Response:**

```json
{
  "response": "A healthy breakfast should include...",
  "toolCalls": [
    {
      "tool": "fillFormField",
      "args": {
        "fieldName": "dietType",
        "value": "balanced",
        "fieldType": "select"
      },
      "result": {
        "success": true,
        "field": "dietType",
        "value": "balanced",
        "message": "Field \"dietType\" has been set to \"balanced\""
      }
    }
  ]
}
```

**Notes:**

- The `toolCalls` field is only present when `enableTools` is true and the AI decides to use tools
- Tool calls can be used to automatically fill form fields based on user conversation

### POST /api/chat/stream

Send a message to the AI chatbot and receive a streaming response via Server-Sent Events (SSE).

**Body:**

```json
{
  "messages": [
    {
      "role": "user",
      "content": "Tell me about protein sources"
    }
  ],
  "enableTools": true
}
```

**Fields:**

- Same as `/api/chat` endpoint

**Response:**
Server-Sent Events (SSE) stream with the following event types:

```
data: {"type":"text","content":"A"}
data: {"type":"text","content":" healthy"}
data: {"type":"text","content":" breakfast"}
data: {"type":"tool_calls","tools":[...]}
data: {"type":"done"}
```

**Event Types:**

- `text`: Contains a chunk of the response text in the `content` field
- `tool_calls`: Contains function calls made by the AI in the `tools` array
- `done`: Signals the end of the stream
- `error`: Indicates an error occurred, with details in the `message` field

**Example Usage (JavaScript):**

```javascript
const eventSource = new EventSource("/api/chat/stream", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    messages: [{ role: "user", content: "Hello!" }],
    enableTools: true,
  }),
})

eventSource.addEventListener("message", (event) => {
  const data = JSON.parse(event.data)
  if (data.type === "text") {
    console.log(data.content)
  } else if (data.type === "tool_calls") {
    console.log("Tools called:", data.tools)
  } else if (data.type === "done") {
    eventSource.close()
  }
})
```

### Function Calling / Form Filling

The chatbot is equipped with a `fillFormField` tool that can automatically populate form fields based on user conversation. When enabled, the AI will:

1. Extract information from natural language
2. Identify which form fields to fill
3. Return structured data that the frontend can use to update forms

**Supported Field Types:**

- `text`: Text input fields
- `number`: Numeric input fields
- `email`: Email input fields
- `select`: Single-select dropdowns
- `multiselect`: Multi-select dropdowns
- `checkbox`: Checkbox inputs
- `date`: Date picker fields
- `textarea`: Multi-line text areas

**Tool Call Structure:**

```json
{
  "tool": "fillFormField",
  "args": {
    "fieldName": "kcalTarget",
    "value": 2000,
    "fieldType": "number"
  },
  "result": {
    "success": true,
    "field": "kcalTarget",
    "value": 2000,
    "message": "Field \"kcalTarget\" has been set to \"2000\""
  }
}
```

## Constants Endpoints

### GET /api/diet-types

Returns all available diet types.

**Response:**

```json
{
  "dietTypes": [
    {
      "id": 1,
      "code": "balanced",
      "name": "Balanced"
    }
  ]
}
```

### GET /api/allergens

Returns all available allergens.

**Response:**

```json
{
  "allergens": [
    {
      "id": 1,
      "code": "gluten",
      "name": "Gluten"
    }
  ]
}
```

### GET /api/meal-types

Returns all available meal types (ordered by sort_order).

**Response:**

```json
{
  "mealTypes": [
    {
      "id": 1,
      "code": "breakfast",
      "displayName": "Breakfast",
      "sortOrder": 1
    }
  ]
}
```

## User Preferences Endpoints

### GET /api/user/preferences

Get all user preferences including diet types, allergens, and meal preferences.

**Query Parameters:**

- `userId` (string, required): UUID of the user

**Response:**

```json
{
  "kcalTarget": 2000,
  "notes": "User preferences notes",
  "dietTypeIds": [1, 3],
  "allergenIds": [2, 5],
  "enabledMealTypeIds": [1, 2, 3],
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### POST /api/user/preferences

Create or update user preferences (upsert operation).

**Body:**

```json
{
  "userId": "uuid",
  "kcalTarget": 2000,
  "notes": "Optional notes",
  "dietTypeIds": [1, 3],
  "allergenIds": [2, 5],
  "enabledMealTypeIds": [1, 2, 3]
}
```

**Response:**

```json
{
  "success": true,
  "message": "Preferences updated successfully"
}
```

## User Likes - Ingredients

### GET /api/user/likes/ingredients

Get all liked ingredients for a user.

**Query Parameters:**

- `userId` (string, required): UUID of the user

**Response:**

```json
{
  "likes": [
    {
      "ingredientId": "uuid",
      "ingredientName": "Tomato",
      "contextMealType": 1
    }
  ]
}
```

### POST /api/user/likes/ingredients

Add a liked ingredient.

**Body:**

```json
{
  "userId": "uuid",
  "ingredientId": "uuid",
  "contextMealType": 1 // Optional - meal type context
}
```

**Response:**

```json
{
  "success": true,
  "message": "Ingredient like added"
}
```

### DELETE /api/user/likes/ingredients

Remove a liked ingredient.

**Body:**

```json
{
  "userId": "uuid",
  "ingredientId": "uuid",
  "contextMealType": 1 // Optional - must match the original context
}
```

**Response:**

```json
{
  "success": true,
  "message": "Ingredient like removed"
}
```

## User Dislikes - Ingredients

### GET /api/user/dislikes/ingredients

Get all disliked ingredients for a user.

**Query Parameters:**

- `userId` (string, required): UUID of the user

**Response:**

```json
{
  "dislikes": [
    {
      "ingredientId": "uuid",
      "ingredientName": "Onion",
      "contextMealType": null
    }
  ]
}
```

### POST /api/user/dislikes/ingredients

Add a disliked ingredient.

**Body:**

```json
{
  "userId": "uuid",
  "ingredientId": "uuid",
  "contextMealType": 1 // Optional
}
```

**Response:**

```json
{
  "success": true,
  "message": "Ingredient dislike added"
}
```

### DELETE /api/user/dislikes/ingredients

Remove a disliked ingredient.

**Body:**

```json
{
  "userId": "uuid",
  "ingredientId": "uuid",
  "contextMealType": 1 // Optional
}
```

**Response:**

```json
{
  "success": true,
  "message": "Ingredient dislike removed"
}
```

## User Likes - Text

### GET /api/user/likes/text

Get all text-based likes for a user.

**Query Parameters:**

- `userId` (string, required): UUID of the user

**Response:**

```json
{
  "likes": [
    {
      "id": "uuid",
      "text": "spicy food",
      "contextMealType": 2
    }
  ]
}
```

### POST /api/user/likes/text

Add a text-based like.

**Body:**

```json
{
  "userId": "uuid",
  "text": "spicy food",
  "contextMealType": 2 // Optional
}
```

**Response:**

```json
{
  "success": true,
  "message": "Text like added",
  "id": "uuid"
}
```

### DELETE /api/user/likes/text/:id

Remove a text-based like.

**URL Parameters:**

- `id` (string, required): UUID of the like entry

**Response:**

```json
{
  "success": true,
  "message": "Text like removed"
}
```

## User Dislikes - Text

### GET /api/user/dislikes/text

Get all text-based dislikes for a user.

**Query Parameters:**

- `userId` (string, required): UUID of the user

**Response:**

```json
{
  "dislikes": [
    {
      "id": "uuid",
      "text": "bitter flavors",
      "contextMealType": null
    }
  ]
}
```

### POST /api/user/dislikes/text

Add a text-based dislike.

**Body:**

```json
{
  "userId": "uuid",
  "text": "bitter flavors",
  "contextMealType": null // Optional
}
```

**Response:**

```json
{
  "success": true,
  "message": "Text dislike added",
  "id": "uuid"
}
```

### DELETE /api/user/dislikes/text/:id

Remove a text-based dislike.

**URL Parameters:**

- `id` (string, required): UUID of the dislike entry

**Response:**

```json
{
  "success": true,
  "message": "Text dislike removed"
}
```

## Meal Plan Generation

### POST /api/meal-plan/generate

Generate a complete meal plan for a specific day using AI (GPT-5 via OpenRouter). The endpoint respects all user preferences including diet types, allergens, meal preferences, likes/dislikes, and calorie targets.

**Body:**

```json
{
  "userId": "uuid",
  "date": "2025-10-15"
}
```

**Fields:**

- `userId` (string, required): UUID of the user
- `date` (string, required): Date in YYYY-MM-DD format

**Response:**

```json
{
  "meals": [
    {
      "mealType": "breakfast",
      "recipe": {
        "name": "Greek Yogurt Parfait",
        "description": "A healthy breakfast with Greek yogurt, fruits, and granola",
        "totalKcal": 350,
        "servings": 1,
        "ingredients": [
          {
            "name": "Greek yogurt",
            "quantity": 200,
            "unit": "g",
            "kcalPer100g": 97
          },
          {
            "name": "Mixed berries",
            "quantity": 100,
            "unit": "g",
            "kcalPer100g": 57
          },
          {
            "name": "Granola",
            "quantity": 30,
            "unit": "g",
            "kcalPer100g": 471
          }
        ],
        "instructions": [
          {
            "stepNo": 1,
            "text": "Place Greek yogurt in a bowl"
          },
          {
            "stepNo": 2,
            "text": "Top with mixed berries"
          },
          {
            "stepNo": 3,
            "text": "Sprinkle granola on top and serve"
          }
        ],
        "mealType": "breakfast",
        "dietTypes": ["balanced", "vegetarian"]
      }
    },
    {
      "mealType": "lunch",
      "recipe": {
        "name": "Grilled Chicken Salad",
        "description": "Fresh salad with grilled chicken breast",
        "totalKcal": 450,
        "servings": 1,
        "ingredients": [
          {
            "name": "Chicken breast",
            "quantity": 150,
            "unit": "g",
            "kcalPer100g": 165
          },
          {
            "name": "Mixed greens",
            "quantity": 100,
            "unit": "g",
            "kcalPer100g": 20
          },
          {
            "name": "Olive oil",
            "quantity": 15,
            "unit": "ml",
            "kcalPer100g": 884
          }
        ],
        "instructions": [
          {
            "stepNo": 1,
            "text": "Season and grill chicken breast until fully cooked"
          },
          {
            "stepNo": 2,
            "text": "Arrange mixed greens on a plate"
          },
          {
            "stepNo": 3,
            "text": "Slice chicken and place on salad"
          },
          {
            "stepNo": 4,
            "text": "Drizzle with olive oil and serve"
          }
        ],
        "mealType": "lunch",
        "dietTypes": ["balanced", "highprotein"]
      }
    }
  ],
  "totalKcal": 1800,
  "notes": "This meal plan is tailored to your preferences and dietary requirements"
}
```

**Features:**

- **AI-Powered Generation**: Uses GPT-5 via OpenRouter to create personalized meal plans
- **Respects User Preferences**:
  - Diet types (vegan, vegetarian, keto, etc.)
  - Allergens and intolerances (strictly avoided)
  - Enabled meal types (breakfast, lunch, dinner, etc.)
  - Calorie targets
  - Liked and disliked ingredients
  - Text-based preferences
- **Automatic Database Storage**: Generated recipes and meal plans are saved to the database
- **Detailed Recipes**: Each meal includes:
  - Ingredient list with quantities and units
  - Step-by-step cooking instructions
  - Calorie information
  - Diet type compatibility

**Error Responses:**

```json
{
  "error": "Failed to generate meal plan",
  "details": "User not found"
}
```

**Status Codes:**

- 200: Success - Meal plan generated and saved
- 400: Bad Request - Invalid userId or date format
- 500: Internal Server Error - AI generation or database error

**Notes:**

- Generation may take 10-30 seconds depending on complexity
- The endpoint creates new recipes in the database if they don't exist
- Ingredients are automatically created or matched with existing ones
- All preferences are fetched fresh from the database for each generation
- The meal plan is saved with a name like "Meal plan for YYYY-MM-DD"

## Implementation Notes

### Validation

All endpoints use Zod schemas for request validation. Invalid requests will return a 400 Bad Request with validation error details.

### Authentication

Currently, endpoints expect a `userId` parameter. These should be protected with authentication middleware in production.

### Error Handling

- 200: Success
- 201: Created
- 400: Bad Request (validation errors)
- 404: Not Found
- 500: Internal Server Error

### Database Queries

The implementation uses Drizzle ORM with direct select queries for better performance and type safety. All mutations are wrapped in transactions where appropriate.

### Context Meal Type

The `contextMealType` field allows users to specify preferences that apply only to specific meal types (e.g., "I like eggs for breakfast but not for dinner").
