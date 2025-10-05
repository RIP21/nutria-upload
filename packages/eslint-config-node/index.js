import nodePlugin from "eslint-plugin-n"
import globals from "globals"

import baseConfig from "@nutria/eslint-config-base"

export {
  defaultRestrictedImportsPatterns,
  defaultRestrictedImportsPaths,
  defaultAllowedInternalModulesPatterns,
  getAllowedInternalModules,
} from "@nutria/eslint-config-base"

/**
 * Main idea of this config is to make everything error from plugins by default, and disable/modify annoying rules afterwards
 * it's not always possible tho.
 * @type {import("eslint").FlatConfig[]} */
export default [
  ...baseConfig,
  nodePlugin.configs["flat/recommended-module"],
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      // TS and import plugin already handles that
      "n/no-missing-import": "off",
      "n/no-unpublished-bin": "error",
      "n/no-mixed-requires": [
        "error",
        {
          grouping: true,
          allowCall: true,
        },
      ],
      "n/no-new-require": "error",
      "n/no-path-concat": "error",
      "n/process-exit-as-throw": "error",

      "n/no-deprecated-api": "error",
      "n/prefer-global/buffer": ["error", "never"],
      "n/prefer-global/console": ["error", "always"],
      "n/prefer-global/process": ["error", "never"],
      "n/prefer-global/text-decoder": ["error", "always"],
      "n/prefer-global/text-encoder": ["error", "always"],
      "n/prefer-global/url-search-params": ["error", "always"],
      "n/prefer-global/url": ["error", "always"],
      "n/prefer-promises/dns": "error",
      "n/prefer-promises/fs": "error",
    },
  },
]
