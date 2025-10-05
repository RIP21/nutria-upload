import fp from "fastify-plugin"

import { executionContext } from "#services/index.js"

/**
 * Plugin to handle default hooks for Fastify instance.
 *
 * @returns {Promise<void>} - A Promise that resolves once the hooks are attached.
 */
export const defaultsPlugin = fp(
  async (fastify) => {
    fastify.addHook("preHandler", (request, _, done) => {
      if (request.url.includes("healthcheck")) {
        done()
      } else {
        request.log.info(
          {
            req: request,
          },
          "request started",
        )
        done()
      }
    })

    fastify.addHook("onResponse", (request, reply, done) => {
      if (request.url.includes("healthcheck")) {
        done()
      } else {
        const responseTime = reply.elapsedTime
        request.log.info(
          {
            response: {
              statusCode: reply.raw.statusCode,
            },
            responseTime,
          },
          "request completed",
        )
        done()
      }
    })

    fastify.addHook("preHandler", (request, _, next) => {
      if (request.url.includes("healthcheck")) {
        next()
      } else {
        executionContext.run(
          {
            reqId: request.id,
          },
          next,
        )
      }
    })

    fastify.addHook("onClose", async ({ log }) => {
      log.info("Closing connections...")
    })
  },
  {
    name: "defaults-plugin",
  },
)
