import { fixupPluginRules } from "@eslint/compat"
import a11y from "eslint-plugin-jsx-a11y"
import reactHooks from "eslint-plugin-react-hooks"
import reactRecommended from "eslint-plugin-react/configs/all.js"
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
  reactRecommended,
  ...baseConfig,
  {
    languageOptions: {
      ...reactRecommended.languageOptions,
      globals: {
        ...globals.serviceworker,
        ...globals.browser,
      },
    },
    settings: {
      react: {
        version: "18",
      },
    },
    plugins: {
      "react-hooks": fixupPluginRules(reactHooks),
      "jsx-a11y": a11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // https://github.com/yannickcr/eslint-plugin-react/tree/master/docs/rules
      "react/forbid-foreign-prop-types": "off",
      "react/forbid-component-props": "off",
      "react/jsx-no-literals": "off",
      "react/jsx-filename-extension": "off",
      "react/jsx-max-depth": "off",
      "react/jsx-sort-props": "off",
      "react/function-component-definition": "off",
      "react/prefer-read-only-props": "off",
      "react/react-in-jsx-scope": "off",
      "react/jsx-props-no-spreading": "off",
      "react/no-multi-comp": "off",
      "react/jsx-no-leaked-render": "off",
      "react/require-default-props": "off",
      "react/prop-types": "off",
      "react/prefer-es6-class": "off",
      "react/no-array-index-key": "off",
      "react/destructuring-assignment": "off",
      "react/hook-use-state": "off",
      "react/jsx-indent": "off",
      "react/jsx-indent-props": "off",
      "react/jsx-newline": "off",
      "react/jsx-max-props-per-line": "off",
      "react/jsx-one-expression-per-line": "off",
      "react/jsx-child-element-spacing": "off",
      "react/jsx-curly-newline": "off",
      "react/jsx-pascal-case": [
        "error",
        {
          allowAllCaps: true,
          ignore: [],
        },
      ],
      // React
      "react/jsx-key": [
        "error",
        {
          checkFragmentShorthand: true,
          checkKeyMustBeforeSpread: true,
          warnOnDuplicates: true,
        },
      ],
      "react/jsx-boolean-value": ["error", "never", { always: [] }],
      "react/jsx-no-bind": [
        "error",
        {
          ignoreRefs: true,
          allowArrowFunctions: true,
          allowFunctions: false,
          allowBind: false,
          ignoreDOMComponents: true,
        },
      ],
      "react/no-unused-prop-types": [
        "error",
        { customValidators: [], skipShapeProps: true },
      ],
      "react/jsx-curly-brace-presence": ["error", "never"],

      // a11y
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/anchor-has-content": "error",
      "jsx-a11y/anchor-is-valid": [
        "error",
        {
          aspects: ["noHref", "invalidHref"],
        },
      ],
      "jsx-a11y/aria-activedescendant-has-tabindex": "error",
      "jsx-a11y/aria-props": "error",
      "jsx-a11y/aria-proptypes": "error",
      "jsx-a11y/aria-role": ["error", { ignoreNonDOM: true }],
      "jsx-a11y/aria-unsupported-elements": "error",
      "jsx-a11y/heading-has-content": "error",
      "jsx-a11y/iframe-has-title": "error",
      "jsx-a11y/img-redundant-alt": "error",
      "jsx-a11y/no-access-key": "error",
      "jsx-a11y/no-distracting-elements": "error",
      "jsx-a11y/no-redundant-roles": "error",
      "jsx-a11y/role-has-required-aria-props": "error",
      "jsx-a11y/role-supports-aria-props": "error",
      "jsx-a11y/scope": "error",
      "jsx-a11y/control-has-associated-label": [
        "error",
        {
          labelAttributes: ["label"],
          controlComponents: [],
          ignoreElements: [
            "audio",
            "canvas",
            "embed",
            "input",
            "textarea",
            "tr",
            "video",
          ],
          ignoreRoles: [
            "grid",
            "listbox",
            "menu",
            "menubar",
            "radiogroup",
            "row",
            "tablist",
            "toolbar",
            "tree",
            "treegrid",
          ],
          depth: 5,
        },
      ],
      "jsx-a11y/click-events-have-key-events": ["warn"],
      "jsx-a11y/html-has-lang": ["error"],
      "jsx-a11y/interactive-supports-focus": ["error"],
      "jsx-a11y/lang": ["error"],
      "jsx-a11y/media-has-caption": ["error", { audio: [], video: [], track: [] }],
      "jsx-a11y/mouse-events-have-key-events": ["error"],
      "jsx-a11y/no-autofocus": ["error", { ignoreNonDOM: true }],
      "jsx-a11y/no-interactive-element-to-noninteractive-role": [
        "error",
        { tr: ["none", "presentation"] },
      ],
      "jsx-a11y/no-noninteractive-element-interactions": [
        "error",
        {
          handlers: [
            "onClick",
            "onMouseDown",
            "onMouseUp",
            "onKeyPress",
            "onKeyDown",
            "onKeyUp",
          ],
        },
      ],
      "jsx-a11y/no-static-element-interactions": [
        "warn",
        {
          handlers: [
            "onClick",
            "onMouseDown",
            "onMouseUp",
            "onKeyPress",
            "onKeyDown",
            "onKeyUp",
          ],
        },
      ],
      "jsx-a11y/tabindex-no-positive": ["error"],
      "jsx-a11y/no-noninteractive-element-to-interactive-role": [
        "error",
        {
          ul: ["listbox", "menu", "menubar", "radiogroup", "tablist", "tree", "treegrid"],
          ol: ["listbox", "menu", "menubar", "radiogroup", "tablist", "tree", "treegrid"],
          li: ["menuitem", "option", "row", "tab", "treeitem"],
          table: ["grid"],
          td: ["gridcell"],
        },
      ],
      "jsx-a11y/no-noninteractive-tabindex": ["error", { tags: [], roles: ["tabpanel"] }],
    },
  },
]
