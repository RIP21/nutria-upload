import * as process from "node:process"

import { createConfig } from "./config/index.js"
import { asciiArt } from "./constants.js"
import { createContainer } from "./container.js"
import { createLogger } from "./services/index.js"
import { createWebserver } from "./webserver.js"

const appConfig = createConfig(process.env)
const logger = createLogger(appConfig)

const diContainer = await createContainer({ logger, appConfig })
const webServer = createWebserver({ logger, appConfig, diContainer })

logger.info(asciiArt)
logger.info(`ENV=${appConfig.ENV}`)
logger.info(`NODE_ENV=${appConfig.NODE_ENV}`)
logger.info(`PORT=${appConfig.PORT}`)
await webServer.listen({
  host: appConfig.isDevMode || appConfig.isTestMode ? "localhost" : "0.0.0.0",
  port: appConfig.PORT || 4000,
})
