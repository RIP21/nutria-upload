import { MessageCircle, Send, X } from "lucide-react"
import { useState, useRef, useEffect } from "react"

import { Button } from "#components/ui/button.js"
import { Card, CardContent, CardHeader, CardTitle } from "#components/ui/card.js"
import { Input } from "#components/ui/input.js"
import { cn } from "#lib/utils.js"

type Message = {
  id: string
  role: "user" | "assistant" | "system"
  content: string
}

type ToolCall = {
  toolName: string
  args: Record<string, unknown>
  result: unknown
}

type ChatbotProps = {
  className?: string
  initialMessage?: string
  showHint?: boolean
  onToolCall?: (toolCall: ToolCall) => void
}

export function Chatbot({ className, initialMessage, showHint = false, onToolCall }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [showHintBubble, setShowHintBubble] = useState(showHint)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen && messages.length === 0 && initialMessage) {
      setMessages([
        {
          id: "initial",
          role: "assistant",
          content: initialMessage,
        },
      ])
    }
  }, [isOpen, initialMessage, messages.length])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:4000"

      // Use streaming to support tool calls
      const response = await fetch(`${apiUrl}/api/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        credentials: "include",
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          enableTools: true,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response")
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error("No response body")
      }

      let assistantMessage = ""
      const assistantMessageId = Date.now().toString()
      let receivedData = false

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split("\n")

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6)) as { type: string; content?: string; toolCall?: ToolCall }
              console.log("📨 SSE event:", data.type, data)
              receivedData = true

              if (data.type === "text" && data.content) {
                assistantMessage += data.content
                setMessages((prev) => {
                  const existing = prev.find((m) => m.id === assistantMessageId)
                  if (existing) {
                    return prev.map((m) =>
                      m.id === assistantMessageId ? { ...m, content: assistantMessage } : m
                    )
                  }
                  return [
                    ...prev,
                    { id: assistantMessageId, role: "assistant", content: assistantMessage },
                  ]
                })
              } else if (data.type === "tool_call" && data.toolCall) {
                // Handle tool call
                console.log("✅ Tool call received:", data.toolCall)
                if (onToolCall) {
                  onToolCall(data.toolCall)
                }
                // Add a system message about the tool call
                const result = data.toolCall.result as { message?: string }
                if (result?.message) {
                  setMessages((prev) => [
                    ...prev,
                    { 
                      id: `${Date.now()}-tool-call`, 
                      role: "system", 
                      content: `✓ ${result.message}` 
                    },
                  ])
                }
              } else if (data.type === "done") {
                break
              }
            } catch (error) {
              console.error("Error parsing SSE data:", error, "Line:", line)
            }
          }
        }
      }

      // If no data was received, show an error
      if (!receivedData || !assistantMessage) {
        throw new Error("No response received from server")
      }
    } catch (error) {
      console.error("Chat error:", error)
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {/* Floating button */}
      {!isOpen && (
        <div className="fixed bottom-4 right-4 z-50 md:bottom-6 md:right-6">
          {showHintBubble && (
            <div className="absolute bottom-16 right-0 mb-2 animate-bounce md:bottom-16">
              <div className="relative rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground shadow-lg md:px-4 md:text-sm">
                <div className="whitespace-nowrap">💬 Ask Nutria for help!</div>
                <div className="absolute -bottom-1 right-4 size-2 rotate-45 bg-primary md:right-6" />
              </div>
            </div>
          )}
          <Button
            onClick={() => {
              setIsOpen(true)
              setShowHintBubble(false)
            }}
            size="icon"
            className={cn(
              "size-12 rounded-full shadow-lg md:size-14",
              className
            )}
          >
            <MessageCircle className="size-5 md:size-6" />
            <span className="sr-only">Open Nutria assistant</span>
          </Button>
        </div>
      )}

      {/* Chat window */}
      {isOpen && (
        <Card className={cn(
          "fixed z-50 shadow-2xl flex flex-col",
          "bottom-4 left-4 right-4 h-[85vh]",
          "md:bottom-6 md:right-6 md:left-auto md:w-[480px] md:h-[88vh]",
          className
        )}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 shrink-0">
            <CardTitle className="text-sm font-medium md:text-base">🥗 Nutria Assistant</CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              className="size-8"
            >
              <X className="size-4" />
              <span className="sr-only">Close chat</span>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 flex-1 overflow-hidden">
            {/* Messages */}
            <div className="flex flex-1 flex-col gap-2 overflow-y-auto rounded-md border p-3 min-h-0">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs md:px-3 md:py-2 md:text-sm",
                    message.role === "user"
                      ? "ml-auto max-w-[85%] bg-primary text-primary-foreground md:max-w-[80%]"
                      : message.role === "system"
                        ? "mx-auto max-w-[90%] bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800"
                        : "mr-auto max-w-[85%] bg-muted md:max-w-[80%]"
                  )}
                >
                  {message.content}
                </div>
              ))}
              {isLoading && (
                <div className="mr-auto max-w-[85%] rounded-lg bg-muted px-2.5 py-1.5 text-xs md:max-w-[80%] md:px-3 md:py-2 md:text-sm">
                  <span className="animate-pulse">Thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                disabled={isLoading}
                className="flex-1 text-sm md:text-base"
              />
              <Button type="submit" size="icon" disabled={isLoading || !input.trim()} className="size-9 md:size-10">
                <Send className="size-3.5 md:size-4" />
                <span className="sr-only">Send message</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </>
  )
}

