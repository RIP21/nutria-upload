import { z } from "zod"
import type { NutriaFastifyInstance } from "#webserver.js"

// Message schema for chat requests
const messageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
})

// Request schema for chat endpoint
const chatRequestSchema = z.object({
  messages: z.array(messageSchema).min(1),
  enableTools: z.boolean().optional().default(true),
})

// Response schema for chat endpoint (when not streaming)
const chatResponseSchema = z.object({
  response: z.string(),
})

// Error response schema
const errorResponseSchema = z.object({
  response: z.string(),
})

export const chatbotRoutes = async (fastify: NutriaFastifyInstance) => {
  // Streaming chat endpoint
  void fastify.post(
    "/api/chat/stream",
    {
      schema: {
        body: chatRequestSchema,
      },
    },
    async (request, reply) => {
      const { messages, enableTools } = request.body
      const { chatbotService } = fastify.di

      try {
        // Set headers for Server-Sent Events with CORS
        void reply.raw.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          "Connection": "keep-alive",
          "X-Accel-Buffering": "no",
          "Access-Control-Allow-Origin": request.headers.origin || "*",
          "Access-Control-Allow-Credentials": "true",
        })
        
        // Flush headers early (if supported)
        const rawWithFlush = reply.raw as { flushHeaders?: () => void }
        if (typeof rawWithFlush.flushHeaders === "function") {
          rawWithFlush.flushHeaders()
        }

        fastify.log.info({ messageCount: messages.length }, "Starting chat stream")

        // Send a keepalive ping to open the stream
        reply.raw.write(`data: ${JSON.stringify({ type: "ping" })}\n\n`)

        // Stream chunks (text and tool calls)
        let chunkCount = 0
        let toolCallCount = 0
        for await (const chunk of chatbotService.streamChat(messages, enableTools)) {
          if (chunk.type === "text" && chunk.content && chunk.content.trim().length > 0) {
            chunkCount += 1
            reply.raw.write(`data: ${JSON.stringify({ type: "text", content: chunk.content })}\n\n`)
          } else if (chunk.type === "tool_call" && chunk.toolCall) {
            toolCallCount += 1
            fastify.log.info({ toolCall: chunk.toolCall }, "Tool call received")
            reply.raw.write(`data: ${JSON.stringify({ type: "tool_call", toolCall: chunk.toolCall })}\n\n`)
          }
        }

        fastify.log.info({ chunkCount, toolCallCount }, "Finished streaming chunks")

        // If no chunks were sent, fall back to non-streaming generation
        if (chunkCount === 0) {
          fastify.log.warn("No chunks received from stream, falling back to non-streaming generation")
          const text = await chatbotService.generateText(messages, enableTools)
          if (text && text.trim().length > 0) {
            reply.raw.write(`data: ${JSON.stringify({ type: "text", content: text })}\n\n`)
          }
        }

        // Send completion event
        reply.raw.write(`data: ${JSON.stringify({ type: "done" })}\n\n`)
        reply.raw.end()
      } catch (error) {
        fastify.log.error(error, "Error streaming chat response")
        if (reply.raw.headersSent) {
          // If headers already sent, write error as SSE event
          reply.raw.write(`data: ${JSON.stringify({ type: "error", message: error instanceof Error ? error.message : "Unknown error" })}\n\n`)
          reply.raw.end()
        } else {
          void reply.status(500).send({
            error: error instanceof Error ? error.message : "Failed to stream chat response",
          })
        }
      }
    },
  )

  // Non-streaming chat endpoint for simpler use cases
  void fastify.post(
    "/api/chat",
    {
      schema: {
        body: chatRequestSchema,
        response: {
          200: chatResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { messages, enableTools } = request.body
      const { chatbotService } = fastify.di

      try {
        const text = await chatbotService.generateText(messages, enableTools)
        
        return await reply.status(200).send({
          response: text,
        })
      } catch (error) {
        fastify.log.error(error, "Error generating chat response")
        return reply.status(500).send({
          response: "Failed to generate response",
        })
      }
    },
  )
}
