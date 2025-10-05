import fs from "node:fs/promises"
import path from "node:path"
import process from "node:process"

import { createConfig } from "#config/index.js"
import { createContainer } from "#container.js"
import { createLogger } from "#services/index.js"
import { createWebserver } from "#webserver.js"

const appConfig = createConfig(process.env)
const logger = createLogger(appConfig)

const diContainer = await createContainer({ logger, appConfig })
const webServer = createWebserver({ logger, appConfig, diContainer })

await webServer.ready()

const openapiSpec = webServer.swagger()

const outputPath = path.join(process.cwd(), "openapi.json")
await fs.writeFile(outputPath, JSON.stringify(openapiSpec, null, 2))

logger.info(`OpenAPI spec generated at ${outputPath}`)

await webServer.close()
// eslint-disable-next-line unicorn/no-process-exit, n/no-process-exit -- it's a CLI script
process.exit(0)
