import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

// Bare specifiers @wolfmcnally/hielo-core may not import (ADR-001, brief section 4).
const FORBIDDEN_IN_CORE =
  /^(svelte|react|react-dom|@wolfmcnally\/hielo)(\/.*)?$|^@cloudscape-design\/.+$/;
const FORBIDDEN_IN_CORE_MESSAGE =
  '@wolfmcnally/hielo-core must not import Svelte, React, Cloudscape or hielo.';

export default defineConfig(
  {
    ignores: [
      '**/dist/',
      '**/node_modules/',
      '**/.svelte-kit/',
      'docs/src/',
      'docs/book/',
      'docs/mdbook-admonish.css',
    ],
  },
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  { languageOptions: { globals: { ...globals.node } } },
  {
    // @wolfmcnally/hielo-core is framework-neutral (ADR-001): no Svelte, React, Cloudscape or UI package,
    // whether imported statically, dynamically with a literal, as a type, or by a relative
    // path into the Svelte package.
    files: ['packages/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: FORBIDDEN_IN_CORE.source, message: FORBIDDEN_IN_CORE_MESSAGE },
            { regex: '^(\\.\\./){2,}svelte(/|$)', message: FORBIDDEN_IN_CORE_MESSAGE },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...[
          `ImportExpression > Literal[value=${FORBIDDEN_IN_CORE}]`,
          `ImportExpression > TemplateLiteral[expressions.length=0] > TemplateElement[value.cooked=${FORBIDDEN_IN_CORE}]`,
          `TSImportType Literal[value=${FORBIDDEN_IN_CORE}]`,
        ].map((selector) => ({ selector, message: FORBIDDEN_IN_CORE_MESSAGE })),
      ],
    },
  },
  {
    files: [
      'packages/svelte/**',
      'apps/**',
      'docs/examples/live.mjs',
      'docs/examples/locale/**',
      'docs/theme/**',
      'docs/browser/**',
    ],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: { parser: ts.parser, extraFileExtensions: ['.svelte'] },
    },
  },
);
