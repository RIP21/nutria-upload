import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import typescriptPlugin from "@typescript-eslint/eslint-plugin"
import typescriptParser from "@typescript-eslint/parser"
import comments from "eslint-plugin-eslint-comments"
import importPlugin from "eslint-plugin-import"
import promise from "eslint-plugin-promise"
import sonarJs from "eslint-plugin-sonarjs"
// import todoPlz from "eslint-plugin-todo-plz"
import eslintPluginUnicorn from "eslint-plugin-unicorn"
import vitest from "eslint-plugin-vitest"
import globals from "globals"

// Make `all` variant for vitest
const vitestAllError = Object.keys(vitest.configs.all.rules).reduce((acc, key) => {
  acc[key] = "error"
  return acc
}, {})

// Make `all` variant for promise
const promiseAllError = Object.keys(promise.rules).reduce((acc, key) => {
  acc[`promise/${key}`] = "error"
  return acc
}, {})

const commentsAllError = Object.keys(comments.configs.recommended.rules).reduce(
  (acc, key) => {
    acc[key] = "error"
    return acc
  },
  {},
)

/**
 * These are to be used as `no-restricted-imports` rule when overriding it
 * @type {{importNames: string[], name: string, message: string}[]}
 */
export const defaultRestrictedImportsPaths = [
  {
    name: "lodash",
    importNames: ["*"],
    message: "Lodash is banned, use radash instead",
  },
  {
    name: "ramda",
    importNames: ["*"],
    message: "Ramda is banned, just don't use it, it's not worth it",
  },
]

/**
 * These are to be used as `no-restricted-imports` rule when overriding it
 * @type {string[]}
 */
export const defaultRestrictedImportsPatterns = ["lodash/*", "[#]*/**/*", "![#]*/*"]

/**
 * These are to be used as `import/no-internal-modules` rule when overriding it
 * @type {string[]}
 */
export const defaultAllowedInternalModulesPatterns = [
  "[#]*/*",
  "*/index.js",
  "*/**.tsx",
  "*/**.ts",
  "~/**",
]

export const getAllowedInternalModules = () => {
  const packageJsonPath = path.join(process.cwd(), "package.json")
  const packageJsonData = fs.readFileSync(packageJsonPath, { encoding: "utf8" })
  const packageJson = JSON.parse(packageJsonData)

  const dependencies = Object.keys(packageJson.dependencies || {})
  const devDependencies = Object.keys(packageJson.devDependencies || {})

  return [...dependencies, ...devDependencies].map((dep) => `${dep}/**`)
}

/**
 * Main idea of this config is to make everything error from plugins by default, and disable/modify annoying rules afterwards
 *
 * @type {import("eslint").FlatConfig[]} */
export default [
  importPlugin.flatConfigs.typescript,
  eslintPluginUnicorn.configs["flat/all"],
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx}"],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        sourceType: "module",
        project: "./tsconfig.json",
        ecmaVersion: "latest",
        parserOptions: {
          ecmaVersion: "latest",
        },
      },
      globals: {
        ...globals.es2024,
      },
    },
    settings: {
      "import/internal-regex": /^#/,
      "import/resolver": {
        typescript: true,
      },
      "import/parsers": {
        "@typescript-eslint/parser": [".ts", ".tsx"],
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
    },
    plugins: {
      "@typescript-eslint": typescriptPlugin,
      promise,
      // "todo-plz": todoPlz,
      sonarjs: sonarJs,
      "eslint-comments": comments,
    },
    rules: {
      // Disable annoying default eslint rules
      "arrow-body-style": "off",
      "capitalized-comments": "off",
      "id-length": "off",
      "line-comment-position": "off",
      "max-lines-per-function": "off",
      "multiline-comment-style": "off",
      "no-duplicate-imports": "off",
      "no-implicit-coercion": "off",
      "no-inline-comments": "off",
      "no-magic-numbers": "off",
      "no-promise-executor-return": "off",
      "no-ternary": "off",
      "sort-imports": "off",
      "sort-keys": "off",
      "prefer-destructuring": "off",
      "no-eq-null": "off",
      "func-style": "off",
      "max-statements": "off",
      "no-undefined": "off",
      "prefer-named-capture-group": "off",
      "max-lines": ["error", { max: 2500 }],

      // unicorn/expiring-to-do-comments" already handles that
      "no-warning-comments": "off",

      // Rules that have special setup
      // http://eslint.org/docs/rules/
      "dot-location": ["error", "property"],
      "no-plusplus": ["error", { allowForLoopAfterthoughts: true }],
      eqeqeq: ["error", "smart"],
      "no-cond-assign": ["error", "except-parens"],
      "no-labels": ["error", { allowLoop: true, allowSwitch: false }],
      "no-mixed-operators": [
        "error",
        {
          groups: [
            ["&", "|", "^", "~", "<<", ">>", ">>>"],
            ["==", "!=", "===", "!==", ">", ">=", "<", "<="],
            ["&&", "||"],
            ["in", "instanceof"],
          ],
          allowSamePrecedence: false,
        },
      ],
      "no-restricted-syntax": ["error", "WithStatement"],
      // The ESLint browser environment defines all browser globals as valid,
      // even though most people don't know some of them exist (e.g. `name` or `status`).
      // This is dangerous as it hides accidentally undefined variables.
      // We blacklist the globals that we deem potentially confusing.
      // To use them, explicitly reference them, e.g. `window.name` or `window.status`.
      "no-restricted-globals": ["error"].concat([
        "addEventListener",
        "blur",
        "close",
        "closed",
        "confirm",
        "defaultStatus",
        "defaultstatus",
        "event",
        "external",
        "find",
        "focus",
        "frameElement",
        "frames",
        "history",
        "innerHeight",
        "innerWidth",
        "length",
        "location",
        "locationbar",
        "menubar",
        "moveBy",
        "moveTo",
        "name",
        "onblur",
        "onerror",
        "onfocus",
        "onload",
        "onresize",
        "onunload",
        "open",
        "opener",
        "opera",
        "outerHeight",
        "outerWidth",
        "pageXOffset",
        "pageYOffset",
        "parent",
        "print",
        "removeEventListener",
        "resizeBy",
        "resizeTo",
        "screen",
        "screenLeft",
        "screenTop",
        "screenX",
        "screenY",
        "scroll",
        "scrollbars",
        "scrollBy",
        "scrollTo",
        "scrollX",
        "scrollY",
        "self",
        "status",
        "statusbar",
        "stop",
        "toolbar",
        "top",
      ]),
      "no-useless-rename": [
        "error",
        {
          ignoreDestructuring: false,
          ignoreImport: false,
          ignoreExport: false,
        },
      ],
      "rest-spread-spacing": ["error", "never"],
      strict: ["error", "never"],
      "unicode-bom": ["error", "never"],
      "no-restricted-properties": [
        "error",
        {
          object: "require",
          property: "ensure",
          message: "Please use import() instead.",
        },
        {
          object: "System",
          property: "import",
          message: "Please use import() instead.",
        },
      ],
      "lines-between-class-members": [
        "error",
        "always",
        { exceptAfterSingleLine: false },
      ],
      "object-shorthand": [
        "error",
        "always",
        { ignoreConstructors: false, avoidQuotes: true },
      ],
      "new-cap": [
        "error",
        {
          newIsCap: true,
          newIsCapExceptions: [],
          capIsNew: false,
          capIsNewExceptions: ["Immutable.Map", "Immutable.Set", "Immutable.List"],
          properties: true,
        },
      ],
      "no-unneeded-ternary": ["error", { defaultAssignment: false }],
      "one-var": ["error", "never"],
      "operator-assignment": ["error", "always"],
      "spaced-comment": [
        "error",
        "always",
        {
          line: { exceptions: ["-", "+"], markers: ["=", "!"] },
          block: {
            exceptions: ["-", "+"],
            markers: ["=", "!", ":", "::"],
            balanced: true,
          },
        },
      ],
      "dot-notation": ["error", { allowKeywords: true, allowPattern: "" }],
      "no-console": ["error", { allow: ["warn", "error", "info"] }],
      "no-else-return": ["error", { allowElseIf: false }],
      "no-empty-function": [
        "error",
        { allow: ["arrowFunctions", "functions", "methods"] },
      ],
      "no-global-assign": ["error", { exceptions: [] }],
      "no-return-assign": ["error", "always"],
      "no-void": [
        "error",
        {
          allowAsStatement: true,
        },
      ],
      "consistent-return": ["error", { treatUndefinedAsUnspecified: false }],

      // eslint-comments
      ...commentsAllError,
      "eslint-comments/require-description": ["error", { ignore: [] }],
      "eslint-comments/disable-enable-pair": "off",

      // Sonar
      ...sonarJs.configs.recommended.rules.recommended,

      // Unicorn
      "unicorn/no-keyword-prefix": "off",
      "unicorn/no-null": "off",
      "unicorn/switch-case-braces": ["error", "avoid"],
      "unicorn/prefer-export-from": [
        "error",
        {
          ignoreUsedVariables: true,
        },
      ],
      // "unicorn/expiring-todo-comments": [
      //   "error",
      //   {
      //     allowWarningComments: false,
      //   },
      // ],
      "unicorn/prevent-abbreviations": [
        "error",
        {
          ignore: [/\w*e2e\w*/, /\w*Ref\w*/],
          replacements: {
            args: false,
            props: false,
            prop: false,
            e2e: false,
            env: false,
            res: false,
            req: false,
            err: false,
            ctx: false,
            ref: false,
            refs: false,
            params: false,
            db: false,
            str: false,
            utils: false,
          },
        },
      ],

      // Import
      ...Object.keys(importPlugin.flatConfigs.recommended.rules).reduce((acc, key) => {
        acc[key] = "error"
        return acc
      }, {}),
      "import/no-extraneous-dependencies": "error",
      "import/no-cycle": ["error", { maxDepth: 1, ignoreExternal: false }],
      "import/no-duplicates": ["error", { "prefer-inline": false }],
      "import/no-useless-path-segments": "error",
      "import/no-default-export": "error",
      "import/export": "error",
      "import/no-mutable-exports": "error",

      "import/no-absolute-path": "error",
      "import/no-dynamic-require": "error",
      "import/no-named-default": "error",
      "import/no-internal-modules": [
        "error",
        {
          allow: defaultAllowedInternalModulesPatterns,
        },
      ],
      "import/no-self-import": "error",
      "import/newline-after-import": "error",
      "import/named": "off",
      "import/no-named-as-default": "error",
      "import/no-named-as-default-member": "error",
      "import/no-relative-parent-imports": "off", // good rule, not compatible with paths/exports though
      "import/no-unresolved": "off",

      // Promise
      ...promiseAllError,
      "promise/prefer-await-to-callbacks": "off",
      "promise/prefer-await-to-then": "off",
      "promise/no-native": "off",
      "promise/avoid-new": "off",

      // To-do plz -- Enable when using Linear
      //       "todo-plz/ticket-ref": [
      //         "error",
      //         {
      //           commentPattern: "(todo|TODO|FIXME|fixme).*\\(([A-Za-z]{1,5}-[0-9]{1,5})\\)",
      //           terms: ["TODO", "FIXME", "todo", "fixme"],
      //           description: `For example: "TODO: [2025-01-01] (MONO-123): Fix copy here, https://linear-link"
      // Where "TODO: [<condition>] (<task-number>: <task-name>)"`,
      //         },
      //       ],
    },
  },
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    rules: {
      ...typescriptPlugin.configs["eslint-recommended"].rules,
      ...typescriptPlugin.configs.all.rules,
      // Disabling annoying rules
      "@typescript-eslint/no-confusing-void-expression": "off",
      "@typescript-eslint/prefer-readonly-parameter-types": "off",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/no-magic-numbers": "off",
      "@typescript-eslint/prefer-destructuring": "off",
      "@typescript-eslint/strict-boolean-expressions": "off",
      "@typescript-eslint/prefer-nullish-coalescing": "off",
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/no-empty-function": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/init-declarations": "off",

      // Rules that proven to be conflicting with or duplicates of ts plugin version of it
      "default-case": "off",
      "no-array-constructor": "off",
      "no-use-before-define": "off",
      "no-unused-expressions": "off",
      "no-unused-vars": "off",
      "no-useless-constructor": "off",
      "no-shadow": "off",
      "no-throw-literal": "off",
      "require-await": "off",
      "consistent-return": "off",

      // TypeScript compilation already ensures that named imports exist in the referenced module
      "import/named": "off",
      "import/namespace": "off",
      "import/default": "off",

      // Other errors with custom configs
      "@typescript-eslint/no-use-before-define": [
        "error",
        {
          functions: false,
          classes: false,
          variables: false,
          typedefs: false,
        },
      ],
      "@typescript-eslint/no-unused-expressions": [
        "error",
        {
          allowShortCircuit: true,
          allowTernary: true,
          allowTaggedTemplates: true,
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "none",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/no-shadow": [
        "error",
        {
          builtinGlobals: false,
          hoist: "functions",
          allow: ["eq"],
          ignoreFunctionTypeParameterNameValueShadow: true,
        },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "interface",
          format: ["PascalCase"],
          custom: {
            regex: "^I[A-Z]",
            match: false,
          },
        },
        {
          selector: "typeLike",
          format: ["PascalCase"],
        },
      ],
      "@typescript-eslint/no-misused-promises": [
        "error",
        {
          checksVoidReturn: {
            arguments: false,
            attributes: false,
          },
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/consistent-type-exports": [
        "error",
        { fixMixedExportsWithInlineTypeSpecifier: false },
      ],
      "@typescript-eslint/no-floating-promises": [
        "error",
        {
          ignoreVoid: true,
        },
      ],
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true, allowNullish: true, allowAny: true },
      ],
    },
  },
  {
    files: ["**/__tests__/**/*", "**/*.{spec,test}.*"],
    plugins: {
      vitest,
    },
    rules: {
      ...vitestAllError,
      "vitest/require-top-level-describe": "off",
      "vitest/max-expects": "off",
      "vitest/no-hooks": "off",
      "promise/catch-or-return": "off",
      "@typescript-eslint/no-unused-expressions": "off",
    },
  },
  // These are at the end, just to make sure no other configs override `no-restricted-imports` that should be explicit and clear
  {
    rules: {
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
    files: [
      "vite.config.ts",
      "vitest.config.ts",
      "tailwind.config.ts",
      "tailwind.config.js",
      "tailwind.config.cjs",
      "postcss.config.js",
      "postcss.config.cjs",
      "eslint.config.js",
      "tsup.config.ts",
      "drizzle.config.ts",
    ],
    rules: {
      "import/no-default-export": "off",
    },
  },
  {
    files: ["**/*.d.ts"],
    rules: {
      "spaced-comment": "off",
    },
  },
  {
    files: ["**/*.test.*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unsafe-type-assertion": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
    },
  }
]
