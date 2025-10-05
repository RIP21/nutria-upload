import type { FastifyZodOpenApiSchema } from "fastify-zod-openapi"
import { z } from "zod"

import type { NutriaFastifyInstance } from "#webserver.js"

export const healthCheckRoute = async (fastify: NutriaFastifyInstance) => {
  void fastify.get(
    "/healthcheck",
    {
      schema: {
        querystring: z.object({
          echo: z.string().optional().meta({
            description: "Echo back the provided string",
            examples: ["hello"],
          }),
        }),
        response: {
          200: z.object({
            status: z.string().meta({
              description: "Health check status",
              examples: ["ok"],
            }),
            echo: z.string().optional().meta({
              description: "Echoed string if provided",
              examples: ["hello"],
            }),
          }),
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    (request, reply) => {
      const { echo } = request.query

      void reply.status(200).send({
        status: "ok",
        ...(echo && { echo }),
      })
    },
  )
}
