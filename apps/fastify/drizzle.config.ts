import process from "node:process"
import { defineConfig } from "drizzle-kit"

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/persistence/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- it's fine here as it's a CLI use
    url: process.env.DB_URL!,
  },
})
