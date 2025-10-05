import fp from "fastify-plugin"

import type { Container, RequestScopedContainer } from "#container.ts"

export const diContainerPlugin = fp(
  async (fastify, options: { diContainer: Container }) => {
    fastify.decorate("di", options.diContainer)
    fastify.decorateRequest("di")
    fastify.decorateRequest("diReqScoped")

    fastify.addHook("onRequest", async (request) => {
      request.di = options.diContainer
      request.diReqScoped = {
        reqId: request.id,
      }
    })
  },
  {
    name: "diContainerPlugin",
  },
)

declare module "fastify" {
  interface FastifyRequest {
    di: Container
    diReqScoped: RequestScopedContainer
  }

  interface FastifyInstance {
    di: Container
  }
}
