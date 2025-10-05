import type { FastifyRequest } from "fastify"
import type { LoggerOptions } from "pino"
import { pino } from "pino"

import type { Config } from "#config/index.js"

import { executionContext } from "./async-context.js"

const createLogger = (config: Config) => {
  const commonLoggerOptions = {
    mixin() {
      return {
        reqId: executionContext.getStore()?.reqId,
      }
    },
    serializers: {
      req(request: FastifyRequest) {
        return {
          method: request.method,
          url: request.url,
        }
      },
    },
  } as Pick<LoggerOptions, "mixin" | "serializers">

  const commonDevelopmentLoggerOptions = {
    transport: {
      target: "pino-pretty",
      options: {
        translateTime: "HH:MM:ss Z",
        ignore: "pid,hostname",
      },
    },
  } as Pick<LoggerOptions, "transport">

  const envToLogger = {
    development: {
      ...commonLoggerOptions,
      ...commonDevelopmentLoggerOptions,
    },
    production: {
      ...commonLoggerOptions,
    },
    test: {
      ...commonLoggerOptions,
      ...commonDevelopmentLoggerOptions,
      level: "error",
    },
  } as Record<"development" | "production" | "test", LoggerOptions>

  return pino(envToLogger[config.env])
}

export { createLogger }
