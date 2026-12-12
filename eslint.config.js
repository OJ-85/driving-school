import js from '@eslint/js'
import tseslint from 'typescript-eslint'

// Correctness-only lint: catches real mistakes, leaves style to the existing code.
export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'public/**', 'tests/browser-*.js'] },
  {
    files: ['src/**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
)
