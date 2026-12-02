/**
 * ESLint (flat config) для apps/admin — Next.js 15 + админка Payload.
 *
 * eslint-config-next@15.4.11 поставляется только в формате eslintrc, поэтому
 * пресеты next/core-web-vitals и next/typescript подключаются через FlatCompat
 * (он конвертирует eslintrc-конфиг в flat). Версия eslint-config-next должна
 * совпадать с версией next в package.json.
 *
 * Скрипт lint вызывает eslint напрямую, а не `next lint`: flat config next lint
 * в Next 15 не понимает, а без конфига открывает интерактивную настройку.
 */
import { FlatCompat } from '@eslint/eslintrc'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const compat = new FlatCompat({
  baseDirectory: __dirname,
})

const eslintConfig = [
  {
    // .next/ — сборка; next-env.d.ts и importMap.js генерируются
    // (next и `payload generate:importmap`)
    ignores: ['.next/', 'next-env.d.ts', 'src/app/(payload)/admin/importMap.js'],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    name: 'idesignart/rules',
    // Явно перечисляем расширения: eslint по умолчанию линтит только *.js/*.mjs/*.cjs,
    // а почти весь код здесь — .ts/.tsx
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      // Явный any и неиспользуемые переменные — предупреждения, а не ошибки
      // (та же политика, что в apps/web/eslint.config.mjs и apps/payload/eslint.config.mjs)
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
      // (та же политика, что в apps/web/eslint.config.mjs и apps/payload/eslint.config.mjs)
      'no-trailing-spaces': 'warn',
    },
  },
]

export default eslintConfig
