/**
 * Локальные правила ESLint проекта — плагин `idesignart/…`, подключается в eslint.config.mjs.
 *
 * Файлы этой папки сами линтятся стандартным набором проекта.
 */
import { getDesignSystem } from './tailwind-design-system.mjs'

// Базовый размер шрифта для перевода px ↔ rem — тот же, что tailwindCSS.rootFontSize
// в расширении Tailwind CSS IntelliSense (16)
const ROOT_FONT_SIZE = 16

/**
 * Обход выражения из шаблона (:class="{ '…': flag }"). Такие узлы не попадают
 * в обычный обход ESLint по visitors, поэтому идём по ключам сами.
 */
function walk(node, visitorKeys, visit) {
  visit(node)
  for (const key of visitorKeys[node.type] || []) {
    const value = node[key]
    if (Array.isArray(value)) {
      for (const child of value) {
        if (child?.type) {
          walk(child, visitorKeys, visit)
        }
      }
    } else if (value?.type) {
      walk(value, visitorKeys, visit)
    }
  }
}

/**
 * Каноническая запись классов Tailwind — то же самое, что диагностика расширения
 * Tailwind CSS IntelliSense `tailwindcss(suggestCanonicalClasses)`:
 * «The class `border-[var(--color-line)]` can be written as `border-line`».
 *
 * Каноническая форма — единственный класс, дающий те же CSS-объявления (считает сам
 * Tailwind). Проверяются:
 *   - class="…" в шаблонах и строки внутри выражений v-bind (:class, :ui, …);
 *   - строковые литералы и шаблонные строки в <script> и .ts (классы в пропсах
 *     компонентов, app.config.ts).
 * Содержимое <style> и комментарии не трогаются.
 */
const tailwindCanonicalClasses = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Suggest the canonical form of a Tailwind class when an equivalent exists',
    },
    fixable: 'code',
    schema: [],
    messages: {
      canonical: 'The class `{{ from }}` can be written as `{{ to }}`.',
      loadFailed: 'The Tailwind theme is not loaded, canonical classes are not checked: {{ error }}',
    },
  },

  create(context) {
    const sourceCode = context.sourceCode
    const state = getDesignSystem()

    if (!state.designSystem) {
      return {
        Program(node) {
          context.report({ node, messageId: 'loadFailed', data: { error: state.error ?? 'unknown error' } })
        },
      }
    }

    const { designSystem } = state

    // Фрагмент исходника, где лежит список классов: проверяем каждое слово
    const checkList = (text, start) => {
      for (const match of text.matchAll(/\S+/g)) {
        const from = match[0]
        const to = designSystem.canonicalizeCandidates([from], { rem: ROOT_FONT_SIZE })[0]
        if (to === undefined || to === from) {
          continue
        }
        const fromStart = start + match.index
        context.report({
          loc: {
            start: sourceCode.getLocFromIndex(fromStart),
            end: sourceCode.getLocFromIndex(fromStart + from.length),
          },
          messageId: 'canonical',
          data: { from, to },
          fix: fixer => fixer.replaceTextRange([fromStart, fromStart + from.length], to),
        })
      }
    }

    // Позиции считаем по тексту исходника, а не по значению узла, чтобы fix попал
    // точно в класс. Экранирование в списках классов не встречается — с ним пропускаем
    const checkLiteral = (node) => {
      const raw = sourceCode.text.slice(node.range[0] + 1, node.range[1] - 1)
      if (raw.includes('\\')) {
        return
      }
      checkList(raw, node.range[0] + 1)
    }

    // Часть шаблонной строки между `…${ и }…` — кавычки и разделители отбрасываем
    const checkTemplateElement = (node) => {
      const raw = sourceCode.getText(node)
      const start = node.range[0] + 1
      const end = node.range[1] - (raw.endsWith('${') ? 2 : 1)
      const text = sourceCode.text.slice(start, end)
      if (text.includes('\\')) {
        return
      }
      checkList(text, start)
    }

    const scriptVisitor = {
      Literal(node) {
        if (typeof node.value === 'string') {
          checkLiteral(node)
        }
      },
      TemplateElement: checkTemplateElement,
    }

    const templateVisitor = {
      // class="…", а также enter-active-class / leave-active-class у <Transition> и т. п.
      'VAttribute[key.name=/class$/][value.type="VLiteral"]'(node) {
        // Диапазон значения у vue-eslint-parser включает кавычки — отбрасываем их
        const raw = sourceCode.getText(node.value)
        const quoted = raw.length >= 2 && /^["']/.test(raw) && raw.endsWith(raw[0])
        const start = node.value.range[0] + (quoted ? 1 : 0)
        checkList(quoted ? raw.slice(1, -1) : raw, start)
      },

      'VDirective[key.name.name="bind"][value.expression]'(node) {
        const { visitorKeys } = sourceCode
        walk(node.value.expression, visitorKeys, (child) => {
          if (child.type === 'Literal' && typeof child.value === 'string') {
            checkLiteral(child)
          } else if (child.type === 'TemplateElement') {
            checkTemplateElement(child)
          }
        })
      },
    }

    // В .vue объединяем посетителей шаблона и скрипта; в .ts остаётся только скрипт
    const { defineTemplateBodyVisitor } = sourceCode.parserServices
    return defineTemplateBodyVisitor
      ? defineTemplateBodyVisitor(templateVisitor, scriptVisitor)
      : scriptVisitor
  },
}

export default {
  rules: {
    'tailwind-canonical-classes': tailwindCanonicalClasses,
  },
}
