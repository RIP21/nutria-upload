module.exports = {
  singleQuote: false,
  semi: false,
  trailingComma: "all",
  printWidth: 90,
  singleAttributePerLine: true,
  importOrder: [
    "<BUILTIN_MODULES>",
    "<THIRD_PARTY_MODULES>",
    "",
    "^@nutria/(.*)$",
    "",
    "~/(.*)$",
    "#(.*)$",
    "",
    "^[./]",
  ],
  plugins: [
    require.resolve("@ianvs/prettier-plugin-sort-imports"),
    require.resolve("prettier-plugin-tailwindcss"),
    require.resolve("prettier-plugin-sql"),
  ],
  tailwindFunctions: ["clsx", "cva", "cn"],
  language: "postgresql",
  overrides: [
    {
      files: [".syncpackrc"],
      options: {
        parser: "json",
      },
    },
  ],
}
