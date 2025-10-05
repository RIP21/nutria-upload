import type { FastifyInstance } from "fastify"
import FastifyBetterAuth from "fastify-better-auth"
import fp from "fastify-plugin"

export const authPlugin = fp(
  async (fastify: FastifyInstance) => {
    const auth = fastify.di.auth

    await fastify.register(FastifyBetterAuth, {
      auth,
    })
  },
  {
    name: "auth-plugin",
    dependencies: ["diContainerPlugin"],
  },
)
