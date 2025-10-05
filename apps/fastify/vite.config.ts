// eslint-disable-next-line spaced-comment -- has to do that to use /// reference thingy
/// <reference types="vite/client" />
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
    setupFiles: ["src/setup-tests.ts"],
  },
})
