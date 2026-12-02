/**
 * ESLint (flat config) для apps/web.
 *
 * База — .nuxt/eslint.config.mjs: её генерирует модуль @nuxt/eslint при
 * `nuxt prepare` / `nuxt dev` / `nuxt build` (файл в .gitignore, руками не правится;
 * prepare выполняется в postinstall). После смены пакетов или nuxt.config.ts
 * при пустом .nuxt выполните `pnpm exec nuxt prepare`.
 *
 * Стандартный stylistic-набор (отступы, кавычки, пробелы в конце строк, порядок
 * импортов, форматирование шаблонов) включён в nuxt.config.ts — `eslint.config.stylistic`.
 *
 * Собственные правила проекта — в eslint/local-rules.mjs.
 *
 * Допишите свои правила ниже, передавая их в withNuxt — поздние перекрывают ранние.
 */
import withNuxt from './.nuxt/eslint.config.mjs'
import localRules from './eslint/local-rules.mjs'

export default withNuxt(
  {
    name: 'idesignart/local-rules',
    plugins: {
      idesignart: localRules,
    },
    rules: {
      // Каноническая запись классов Tailwind — те же подсказки, что показывает
      // расширение Tailwind CSS IntelliSense (border-[var(--color-line)] → border-line).
      // Чинится source.fixAll в редакторе и `eslint --fix`
      'idesignart/tailwind-canonical-classes': 'warn',
    },
  },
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

      // Шаблоны в проекте компактные: до 3 атрибутов на строке, содержимое элемента
      // рядом с тегами. Стандарт (stylistic) требует по одному атрибуту на строку и
      // содержимое на отдельной строке — это переписало бы ~350 элементов в 30 файлах.
      // Для полного стандарта удалите эти две строки и выполните `pnpm exec eslint . --fix`
      'vue/max-attributes-per-line': ['warn', { singleline: { max: 3 }, multiline: { max: 1 } }],
      'vue/singleline-html-element-content-newline': 'off',

      // catch / finally / else — на той же строке, что и закрывающая скобка (1tbs).
      // Стандарт (stylistic) переносит их на новую строку (stroustrup)
      '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true }],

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
