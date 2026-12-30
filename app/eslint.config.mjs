import tseslint from "typescript-eslint";
export default tseslint.config(
  {ignores:[".next/**","node_modules/**","lib/stellar/bindings/**","lib/stellar/v2/**","tests/wallet/**","tests/v2-wallet/**"]},
  ...tseslint.configs.recommended,
  {files:["**/*.ts","**/*.tsx"],rules:{"@typescript-eslint/no-unused-vars":["error",{"argsIgnorePattern":"^_","varsIgnorePattern":"^_"}]}}
);
