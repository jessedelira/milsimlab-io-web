import js from '@eslint/js'
import * as tsParser from '@typescript-eslint/parser'
import solid from 'eslint-plugin-solid/configs/typescript'
import { defineConfig } from 'eslint/config'
import globals from 'globals'

export default defineConfig([
  js.configs.recommended,
  {
    ignores: ['dist/'],
    files: ['**/*.{ts,tsx}'],
    ...solid,
    languageOptions: {
      parser: tsParser,
      parserOptions: { project: 'tsconfig.json' },
      globals: { ...globals.browser },
    },
    rules: {
      // Function-type parameter names (e.g. `(value: string) => void`) are
      // documentation, not bindings. Let TypeScript flag truly unused params
      // via tsconfig if desired; eslint shouldn't double-flag type positions.
      'no-unused-vars': ['error', { args: 'none' }],
    },
  },
])
