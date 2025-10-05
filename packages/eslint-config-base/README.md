# ESLint Config Base

This is a base configuration for ESLint that can be used in any JavaScript or TypeScript project.

## Installation

To install this configuration, run the following command in your terminal:

```bash
npm install --save-dev @nutria/eslint-config-base
```

## Usage

After installation, you can add this to your `eslint.config.js` file:

```javascript
import config, {
  defaultRestrictedImportsPaths,
  defaultRestrictedImportsPatterns,
} from "@nutria/eslint-config-base"

// eslint-disable-next-line import/no-default-export -- eslint expects default export
export default [
  ...config,
  // Below is how you can extend restricted imports
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            ...defaultRestrictedImportsPaths,
            {
              name: "graphql",
              importNames: ["GraphQLError"],
              message:
                "Direct import of GraphQLError should be EXTREMELY RARE. User ready primitives from #schema/errors folder",
            },
          ],
          patterns: defaultRestrictedImportsPatterns,
        },
      ],
    },
  },
]
```

This will apply the base ESLint rules to your project.
