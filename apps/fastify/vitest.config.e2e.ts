/* eslint-disable import/no-default-export -- normal for vite */
import process from "node:process"
import { defineConfig } from "vite"

export default defineConfig({
  test: {
    coverage: {
      reporter: ["text"],
      provider: "v8",
    },
    environment: "node",
    env: process.env,
    setupFiles: ["src/e2e.setup-tests.ts"],
    globalSetup: "./global-setup.e2e.ts",
    include: ["**/*.test.e2e.{ts,mts,cts}", "**/*.test.integration.{ts,mts,cts}"],
    teardownTimeout: 10_000,
    testTimeout: 15_000,
    hookTimeout: 10_000,
    // Run tests sequentially to avoid database conflicts
    fileParallelism: false,
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },
  },
})
