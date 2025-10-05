// eslint-disable-next-line n/no-unsupported-features/node-builtins -- lib
import { AsyncLocalStorage } from "node:async_hooks"

// This context is used to provide reqId to ALL the logger calls happening during request resolution
export const executionContext = new AsyncLocalStorage<{
  reqId: string
}>()
