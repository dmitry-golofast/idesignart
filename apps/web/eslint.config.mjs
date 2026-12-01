/**
 * ESLint (flat config) для apps/web.
 *
 * База — .nuxt/eslint.config.mjs: её генерирует модуль @nuxt/eslint при
 * `nuxt prepare` / `nuxt dev` / `nuxt build` (файл в .gitignore, руками не правится;
 * prepare выполняется в postinstall). После смены пакетов или nuxt.config.ts
 * при пустом .nuxt выполните `pnpm exec nuxt prepare`.
 *
 * Допишите свои правила ниже, передавая их в withNuxt — поздние перекрывают ранние.
 */
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  {
    name: 'idesignart/rules',
    rules: {
      // Void-элементы в проекте всегда самозакрытые (<img … />, <input … />);
      // дефолт пресета требует обратного (<img>) и сыпал предупреждениями на 13 мест
      'vue/html-self-closing': ['warn', {
        html: { void: 'always', normal: 'always', component: 'always' },
        svg: 'always',
        math: 'always',
      }],

      // Явный any и неиспользуемые переменные — предупреждения, а не ошибки
      // (та же политика, что была в корневом eslint.config.mjs до перехода
      // на монорепо): код с ними линт проходит, но замечания остаются на виду.
      // Остальные опции no-unused-vars — дефолтные из пресета typescript.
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
    },
  },
)
