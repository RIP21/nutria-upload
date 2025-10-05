import swagger from "@fastify/swagger"
import swaggerUI from "@fastify/swagger-ui"
import type { FastifyPluginAsync } from "fastify"
import fastifyPlugin from "fastify-plugin"
import {
  fastifyZodOpenApiPlugin,
  fastifyZodOpenApiTransform,
  fastifyZodOpenApiTransformObject,
} from "fastify-zod-openapi"

export const swaggerPlugin: FastifyPluginAsync = fastifyPlugin(async (fastify) => {
  await fastify.register(fastifyZodOpenApiPlugin)

  await fastify.register(swagger, {
    openapi: {
      info: {
        title: "Nutria API",
        description: "API documentation for Nutria",
        version: "1.0.0",
      },
      servers: [
        {
          url: "http://localhost:4000",
          description: "Development server",
        },
      ],
      openapi: "3.1.0",
    },
    transform: fastifyZodOpenApiTransform,
    transformObject: fastifyZodOpenApiTransformObject,
  })

  await fastify.register(swaggerUI, {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: true,
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
  })
})