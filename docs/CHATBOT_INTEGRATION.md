# Chatbot Integration with Mastra.ai

This document describes the AI chatbot integration using Mastra.ai and OpenRouter for the Nutria backend.

## Overview

The chatbot integration provides:
- **Conversational AI**: Natural language interactions with GPT-4 Turbo via OpenRouter
- **Streaming Responses**: Real-time token streaming using Server-Sent Events (SSE)
- **Function Calling**: Automatic form filling based on user conversations
- **Type Safety**: Full TypeScript support with Zod validation

## Architecture

### Components

1. **Service Layer** (`src/services/chatbot.ts`)
   - `createChatbotService`: Factory function that creates the chatbot service
   - `createFormFillingTool`: Defines the form filling tool for function calling
   - `ChatbotService`: Interface for chatbot operations

2. **Route Layer** (`src/routes/chatbot.ts`)
   - `POST /api/chat`: Non-streaming endpoint for complete responses
   - `POST /api/chat/stream`: Streaming endpoint using SSE

3. **Configuration** (`src/config/config.ts`)
   - `OPENROUTER_API_KEY`: OpenRouter API key configuration

## OpenRouter vs OpenAI

**Decision: We chose OpenRouter** for the following reasons:

### OpenRouter Advantages
✅ **Already Provisioned**: API key provided and configured  
✅ **Multi-Model Support**: Easy switching between GPT-4, Claude, and other models  
✅ **Cost Effective**: Competitive pricing with transparent costs  
✅ **OpenAI Compatible**: Uses standard OpenAI SDK format  
✅ **Fallback Options**: Can route to alternative models if primary is unavailable  

### Technical Details
- **Base URL**: `https://openrouter.ai/api/v1`
- **Current Model**: `openai/gpt-5`
- **Context Length**: 1,047,576 tokens
- **SDK**: `@ai-sdk/openai` with custom baseURL
- **Fee**: 5% platform fee on top of model costs
- **Pricing**: $1.25/M input tokens, $10.00/M output tokens

## Features

### 1. Streaming Chat

```typescript
// Service usage
const stream = await chatbotService.streamChat(messages)
for await (const chunk of stream) {
  console.log(chunk)
}
```

**HTTP Request:**
```bash
curl -X POST http://localhost:4000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "Hello!"}],
    "enableTools": false
  }'
```

**Response (SSE):**
```
data: {"type":"text","content":"Hello"}
data: {"type":"text","content":"!"}
data: {"type":"text","content":" How"}
data: {"type":"done"}
```

### 2. Function Calling for Form Filling

The chatbot can automatically fill form fields based on user conversations.

**Example Conversation:**
```
User: "I want to eat 2000 calories per day and prefer a vegetarian diet"
Bot: "I'll set that up for you..."
     [Calls fillFormField tool]
     - fieldName: "kcalTarget", value: 2000, fieldType: "number"
     - fieldName: "dietType", value: "vegetarian", fieldType: "select"
```

**Tool Call Response:**
```json
{
  "toolCalls": [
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
  ]
}
```

### 3. Supported Form Field Types

- `text`: Text input fields
- `number`: Numeric input fields  
- `email`: Email input fields
- `select`: Single-select dropdowns
- `multiselect`: Multi-select dropdowns
- `checkbox`: Checkbox inputs
- `date`: Date picker fields
- `textarea`: Multi-line text areas

## Configuration

### Environment Variables

Add to `.env.local`:
```env
OPENROUTER_API_KEY="sk-or-v1-..."
```

The key is already configured in the project.

### Agent Configuration

The agent is configured in `src/services/chatbot.ts`:

```typescript
const chatbotAgent = new Agent({
  name: "nutria-assistant",
  instructions: `You are a helpful assistant for Nutria...`,
  model: openrouter("openai/gpt-5"),
  tools: {
    fillFormField: formFillingTool,
  },
})
```

**Agent Capabilities:**
- Answers questions about nutrition and meal planning
- Extracts information from natural language
- Fills form fields automatically
- Maintains conversation context

## API Endpoints

### POST /api/chat

**Request:**
```json
{
  "messages": [
    {"role": "user", "content": "What is a healthy breakfast?"}
  ],
  "enableTools": true
}
```

**Response:**
```json
{
  "response": "A healthy breakfast should include...",
  "toolCalls": [...]  // Optional, only if tools were used
}
```

### POST /api/chat/stream

**Request:** Same as `/api/chat`

**Response:** Server-Sent Events stream
- Event type `text`: Text chunks
- Event type `tool_calls`: Function call results
- Event type `done`: Stream completion
- Event type `error`: Error information

## Frontend Integration

### Non-Streaming Example

```typescript
async function chat(message: string) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: message }],
      enableTools: true
    })
  })
  
  const data = await response.json()
  console.log(data.response)
  
  // Handle tool calls to update form
  if (data.toolCalls) {
    data.toolCalls.forEach(call => {
      updateFormField(call.result.field, call.result.value)
    })
  }
}
```

### Streaming Example

```typescript
async function streamChat(message: string) {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: message }],
      enableTools: true
    })
  })
  
  const reader = response.body?.getReader()
  const decoder = new TextDecoder()
  
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    
    const chunk = decoder.decode(value)
    const lines = chunk.split('\n')
    
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6))
        
        if (data.type === 'text') {
          // Append text to UI
          appendToChat(data.content)
        } else if (data.type === 'tool_calls') {
          // Update form fields
          data.tools.forEach(call => {
            updateFormField(call.result.field, call.result.value)
          })
        }
      }
    }
  }
}
```

## Testing

### Running Tests

```bash
# From apps/fastify directory
pnpm test:e2e -- chatbot
```

### Test Coverage

The e2e tests in `src/routes/chatbot.test.e2e.ts` cover:
- ✅ Basic chat responses
- ✅ Tool-enabled conversations
- ✅ Streaming responses
- ✅ Conversation context handling
- ✅ Input validation
- ✅ Error handling

## Development

### Local Testing

1. Start the infrastructure:
```bash
pnpm dev:infra
```

2. Run migrations:
```bash
pnpm dev:db:migrate
```

3. Start the server:
```bash
pnpm run
```

4. Test the chatbot:
```bash
curl -X POST http://localhost:4000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Hello!"}],"enableTools":false}'
```

### Debugging

Enable debug logging in `src/services/chatbot.ts`:
```typescript
const stream = await chatbotAgent.streamVNext(lastMessage, {
  format: "aisdk",
  modelSettings: {
    temperature: 0.7,
  },
  onChunk: (chunk) => console.log('Chunk:', chunk),
  onError: ({ error }) => console.error('Error:', error),
})
```

## Model Configuration

### Changing Models

To switch to a different model, update `src/services/chatbot.ts`:

```typescript
// Use GPT-5 (current, latest)
model: openrouter("openai/gpt-5")

// Use GPT-4 (previous generation)
model: openrouter("openai/gpt-4")

// Use Claude
model: openrouter("anthropic/claude-3-5-sonnet")

// Use GPT-3.5 (cheaper)
model: openrouter("openai/gpt-3.5-turbo")
```

### Model Settings

Adjust temperature and other parameters:
```typescript
modelSettings: {
  temperature: 0.7,  // 0.0 = deterministic, 1.0 = creative
  maxTokens: 2000,   // Maximum response length
  topP: 0.9,         // Nucleus sampling
}
```

## Cost Optimization

### Tips to Reduce Costs

1. **Use Streaming**: Allows early termination if response is sufficient
2. **Limit Context**: Only send recent messages, not entire conversation history
3. **Cheaper Models**: Use GPT-3.5 for simple queries, GPT-4 for complex ones
4. **Caching**: Cache common responses for frequently asked questions
5. **Tool Optimization**: Limit tool calls to when explicitly needed

### Monitoring Costs

OpenRouter provides usage dashboards at: https://openrouter.ai/dashboard

## Security Considerations

1. **API Key Security**: 
   - ✅ Stored in encrypted `.env.local` file
   - ✅ Never exposed to frontend
   - ✅ Validated on server startup

2. **Rate Limiting**: Consider implementing rate limits for production
3. **Input Sanitization**: All inputs validated with Zod schemas
4. **Authentication**: Add authentication middleware before deploying to production

## Troubleshooting

### Common Issues

**Problem**: "OPENROUTER_API_KEY is required"
**Solution**: Run `pnpm dotenvx:decrypt` and ensure key is in `.env.local`

**Problem**: Streaming not working
**Solution**: Ensure `Content-Type: text/event-stream` headers are not blocked

**Problem**: Tool calls not triggering
**Solution**: Check that `enableTools: true` in request body

**Problem**: Zod version warnings
**Solution**: The project uses Zod v4 which is compatible with Mastra's v3 requirements

## Future Enhancements

Potential improvements:
- [ ] Add conversation memory/history storage
- [ ] Implement rate limiting per user
- [ ] Add multi-language support
- [ ] Create custom tools for recipe suggestions
- [ ] Add voice input/output capabilities
- [ ] Implement cost tracking per user
- [ ] Add A/B testing for different prompts
- [ ] Integrate with meal planning workflow

## References

- [Mastra.ai Documentation](https://mastra.ai/docs)
- [OpenRouter Documentation](https://openrouter.ai/docs)
- [AI SDK Documentation](https://sdk.vercel.ai/docs)
- [Server-Sent Events Specification](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)

