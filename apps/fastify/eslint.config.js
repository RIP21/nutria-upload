import config, {
  defaultAllowedInternalModulesPatterns,
  defaultRestrictedImportsPaths,
  defaultRestrictedImportsPatterns,
  getAllowedInternalModules,
} from "@nutria/eslint-config-node"

export default [
  ...config,
  {
    rules: {
      "import/no-internal-modules": [
        "error",
        {
          allow: [
            ...defaultAllowedInternalModulesPatterns,
            ...getAllowedInternalModules(),
          ],
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: defaultRestrictedImportsPaths,
          patterns: defaultRestrictedImportsPatterns,
        },
      ],
    },
  },
  {
    ignores: ["coverage", "src/services/mailhog/api.ts", "src/types/openapi.d.ts"],
  },
]
