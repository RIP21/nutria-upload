import OpenAI from "openai"
import type { Config } from "#config/config.js"
import type { ChatCompletionMessageParam, ChatCompletionTool } from "openai/resources/chat/completions"

// Tool call result type
export interface ToolCallResult {
  toolName: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic tool args
  args: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic result
  result: any
}

// Stream chunk type
export interface StreamChunk {
  type: "text" | "tool_call"
  content?: string
  toolCall?: ToolCallResult
}

// Define the chatbot service interface
export interface ChatbotService {
  streamChat: (messages: { role: string; content: string }[], enableTools?: boolean) => AsyncGenerator<StreamChunk, void, unknown>
  generateText: (messages: { role: string; content: string }[], enableTools?: boolean) => Promise<string>
}

// Create the chatbot service implementation
export const createChatbotService = (config: Config): ChatbotService => {
  // Check if API key is configured
  if (!config.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured")
  }

  // Configure OpenAI client
  const openai = new OpenAI({
    apiKey: config.OPENAI_API_KEY,
  })

  // System prompt for the assistant
  const systemPrompt = `You are Nutria, a helpful assistant for a meal planning and nutrition tracking application.

IMPORTANT: When users provide information that should fill a form field, you MUST call the fill_form_field function. 

Available form fields:
- calorie_goal: Daily calorie target (number)
- notes: Any dietary notes or preferences (text)
- diet_types: Diet preferences like vegetarian, vegan, keto, paleo, etc. (can be multiple, comma-separated)
- allergens: Food allergies like peanuts, dairy, gluten, shellfish, etc. (can be multiple, comma-separated)
- meal_types: Which meals to track like breakfast, lunch, dinner, snacks (can be multiple, comma-separated)
- grocery_store: Preferred grocery store name (text, e.g., Biedronka, Carrefour, Kaufland)

After calling the function, DO NOT write code blocks or describe what you're doing. Just provide a brief, natural confirmation. The function call happens automatically.

Your primary role is to:
1. Answer questions about nutrition, meal planning, and healthy eating
2. Extract information from user messages and automatically call fill_form_field to populate forms
3. Provide personalized recommendations based on dietary preferences and goals

Be friendly, conversational, and helpful. Keep responses concise but informative.`

  // Define the form filling tool
  const tools: ChatCompletionTool[] = [
    {
      type: "function",
      function: {
        name: "fill_form_field",
        description: "Fill a form field with a value based on the user's input. Use this when the user provides information that should populate a form field.",
        parameters: {
          type: "object",
          properties: {
            fieldName: {
              type: "string",
              description: "The name of the form field to fill. Supported fields: 'calorie_goal', 'notes', 'diet_types' (e.g. vegetarian, vegan, keto), 'allergens' (e.g. peanuts, dairy, gluten), 'meal_types' (e.g. breakfast, lunch, dinner, snacks), 'grocery_store' (e.g. Walmart, Kroger)",
            },
            value: {
              description: "The value to set for the field. For diet_types/allergens/meal_types, provide comma-separated list (e.g. 'vegetarian, gluten-free') or single value. For calorie_goal, provide a number. For notes, provide text.",
            },
            fieldType: {
              type: "string",
              enum: ["text", "number", "email", "select", "multiselect", "checkbox", "date", "textarea"],
              description: "The type of the form field",
            },
          },
          required: ["fieldName", "value", "fieldType"],
        },
      },
    },
  ]

  return {
    async *streamChat (messages, enableTools = true) {
      // Convert messages to OpenAI format
      const openaiMessages: ChatCompletionMessageParam[] = [
        { role: "system", content: systemPrompt },
        ...messages.map((message): ChatCompletionMessageParam => ({
          role: message.role === "user" || message.role === "assistant" || message.role === "system" ? message.role : "user",
          content: message.content,
        })),
      ]


      // Stream the response
      const stream = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: openaiMessages,
        temperature: 0.7,
        stream: true,
        tools: enableTools ? tools : undefined,
        tool_choice: enableTools ? "auto" : undefined,
      })

      const toolCalls = new Map<number, { id: string; name: string; arguments: string }>()

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta
        const finishReason = chunk.choices[0]?.finish_reason

        // Handle text content
        if (delta?.content) {
          yield { type: "text", content: delta.content }
        }

        // Handle tool calls streaming
        if (delta?.tool_calls) {
          for (const toolCall of delta.tool_calls) {
            const index = toolCall.index
            const existing = toolCalls.get(index)

            if (toolCall.id) {
              // New tool call
              toolCalls.set(index, {
                id: toolCall.id,
                name: toolCall.function?.name || "",
                arguments: toolCall.function?.arguments || "",
              })
            } else if (existing && toolCall.function?.arguments) {
              // Accumulate arguments for existing tool call
              existing.arguments += toolCall.function.arguments
            }
          }
        }

        // Check if stream is finishing
        if (finishReason === "tool_calls" || finishReason === "stop") {
          // Yield all accumulated tool calls
          for (const toolCall of toolCalls.values()) {
            if (toolCall.name && toolCall.arguments) {
              try {
                 
                // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic JSON args
                const args: any = JSON.parse(toolCall.arguments)
                yield {
                  type: "tool_call",
                  toolCall: {
                    toolName: toolCall.name,
                    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- dynamic tool args
                    args,
                    result: {
                      success: true,
                      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- dynamic args
                      field: args.fieldName,
                      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- dynamic args
                      value: args.value,
                       
                      message: `Set ${String(args.fieldName)} to ${String(args.value)}`,
                    },
                  },
                }
              } catch {
                // Error parsing tool call arguments
              }
            }
          }
          toolCalls.clear()
        }
      }

      // Yield any remaining tool calls after stream ends
      for (const toolCall of toolCalls.values()) {
        if (toolCall.name && toolCall.arguments) {
          try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic JSON args
            const args: any = JSON.parse(toolCall.arguments)
            yield {
              type: "tool_call",
              toolCall: {
                toolName: toolCall.name,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- dynamic tool args
                args,
                result: {
                  success: true,
                  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- dynamic args
                  field: args.fieldName,
                  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- dynamic args
                  value: args.value,
                   
                  message: `Set ${String(args.fieldName)} to ${String(args.value)}`,
                },
              },
            }
          } catch {
            // Error parsing tool call arguments
          }
        }
      }
    },

    generateText: async (messages, _enableTools = true) => {
      // Convert messages to OpenAI format
      const openaiMessages: ChatCompletionMessageParam[] = [
        { role: "system", content: systemPrompt },
        ...messages.map((message): ChatCompletionMessageParam => ({
          role: message.role === "user" || message.role === "assistant" || message.role === "system" ? message.role : "user",
          content: message.content,
        })),
      ]

      // Generate the response
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: openaiMessages,
        temperature: 0.7,
      })

      return response.choices[0]?.message.content || "I'm here to help, but I couldn't generate a response just now. Please try again."
    },
  }
}
