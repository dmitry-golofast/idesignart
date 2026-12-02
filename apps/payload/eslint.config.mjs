/**
 * ESLint (flat config) для apps/payload — конфиг Payload CMS, чистый TypeScript.
 *
 * База — @eslint/js (recommended) + @typescript-eslint (recommended), без
 * type-aware-правил: им нужен parserOptions.project, и линт заметно медленнее.
 *
 * Правила проекта — в конце объекта `idesignart/typescript` (после recommended):
 * поздние записи перекрывают ранние.
 */
import js from '@eslint/js'
import tsParser from '@typescript-eslint/parser'
import tsPlugin from '@typescript-eslint/eslint-plugin'

export default [
  {
    // types/payload.ts генерируется `pnpm generate:types`
    ignores: ['types/'],
  },
  js.configs.recommended,
  {
    name: 'idesignart/typescript',
    files: ['**/*.ts', '**/*.mts', '**/*.cts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      // Отключает core-правила, которые TypeScript проверяет сам (no-undef, no-unused-vars…)
      ...tsPlugin.configs['eslint-recommended'].overrides[0].rules,
      ...tsPlugin.configs.recommended.rules,

      // --- правила проекта ---
      // Явный any и неиспользуемые переменные — предупреждения, а не ошибки
      // (та же политика, что в apps/web/eslint.config.mjs)
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', {
        vars: 'all',
        args: 'after-used',
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        ignoreRestSiblings: true,
        destructuredArrayIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^(_|ignore)',
      }],
      // Пробелы в конце строк — предупреждение, чинится на сохранении
      // (та же политика, что в apps/web/eslint.config.mjs и apps/admin/eslint.config.mjs)
      'no-trailing-spaces': 'warn',
    },
  },
  {
    // Сигнатуру миграций ({ payload, req }) => … генерирует сам Payload,
    // и аргументы в ней часто не нужны: не считаем их неиспользуемыми
    files: ['src/migrations/**/*.ts'],
    name: 'idesignart/migrations',
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { args: 'none' }],
    },
  },
]
