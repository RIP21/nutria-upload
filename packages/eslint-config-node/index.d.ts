import type { Linter } from "eslint"

declare const config: Linter.FlatConfig[]
export default config
export const defaultRestrictedImportsPaths: {
  importNames: string[]
  name: string
  message: string
}[][]
export const defaultRestrictedImportsPatterns: string[]
export const defaultAllowedInternalModulesPatterns: string[]
export function getAllowedInternalModules(): string[]
