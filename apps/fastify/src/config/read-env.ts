import * as fs from "node:fs"
import path from "node:path"
import process from "node:process"
import * as dotenv from "dotenv"

type Env = Record<string, string | undefined> & {
  ENV?: string
  NODE_ENV?: string
}

export function readEnv(env: Env) {
  const ENV = env.ENV
  if (!ENV) {
    throw new Error("The ENV environment variable is required but was not specified.")
  }

  if (!env.NODE_ENV) {
    throw new Error(
      "The NODE_ENV environment variable is required but was not specified.",
    )
  }

  const dotenvFile = path.resolve(`${process.cwd()}/.env.${ENV}`)

  if (fs.existsSync(dotenvFile)) {
    dotenv.config({
      path: dotenvFile,
    })
  }

  return env // Assuming you want to return the modified env, adjust as needed
}
