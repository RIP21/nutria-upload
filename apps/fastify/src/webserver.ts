import cookie from "@fastify/cookie"
import cors from "@fastify/cors"
import { init } from "@paralleldrive/cuid2"
import createFastifyServer from "fastify"
import {
  type FastifyZodOpenApiTypeProvider,
  serializerCompiler,
  validatorCompiler,
} from "fastify-zod-openapi"
import type { Logger } from "pino"

import type { Config } from "#config/index.js"
import type { Container } from "#container.js"
import { authPlugin } from "#plugins/auth.js"
import { defaultsPlugin } from "#plugins/defaults.js"
import { diContainerPlugin } from "#plugins/di-container.js"
import { swaggerPlugin } from "#plugins/swagger.js"
import {
  chatbotRoutes,
  constantsRoutes,
  grocerySearchRoutes,
  healthCheckRoute,
  mealPlanRoutes,
  meRoutes,
  userLikesDislikesRoutes,
  userPreferencesRoutes,
} from "#routes/index.js"

export const createWebserver = ({
  logger,
  appConfig: _,
  diContainer,
}: {
  logger: Logger
  appConfig: Config
  diContainer: Container
}) => {
  const length = 10 // 50% odds of collision after ~51,386,368 ids
  const cuid = init({ length })
  const webServer = createFastifyServer({
    trustProxy: true,
    disableRequestLogging: true,
    genReqId: () => cuid(),
    loggerInstance: logger,
  })
    .setValidatorCompiler(validatorCompiler)
    .setSerializerCompiler(serializerCompiler)
    .withTypeProvider<FastifyZodOpenApiTypeProvider>()
  void webServer.register(cors, {
    origin: true, // Allow all origins in development
    credentials: true, // Allow cookies
  })
  void webServer.register(cookie)
  void webServer.register(defaultsPlugin)
  void webServer.register(swaggerPlugin)
  void webServer.register(diContainerPlugin, { diContainer })
  void webServer.register(authPlugin)

  // Register routes
  void webServer.register(healthCheckRoute)
  void webServer.register(constantsRoutes)
  void webServer.register(meRoutes)
  void webServer.register(userPreferencesRoutes)
  void webServer.register(userLikesDislikesRoutes)
  void webServer.register(chatbotRoutes)
  void webServer.register(mealPlanRoutes)
  void webServer.register(grocerySearchRoutes)

  return webServer
}
export type NutriaFastifyInstance = ReturnType<typeof createWebserver>
