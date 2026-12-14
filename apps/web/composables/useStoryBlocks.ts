import type { MaybeRefOrGetter } from 'vue'
import type { Project } from '#shared/types/payload'

/**
 * useStoryBlocks — блоки описания страницы-«статьи» (услуга, кейс) для
 * ArticleStory: шесть блоков группы story — как описание проекта у референса
 * (primedecor.framer.website): Overview / The Challenge / Our Solution /
 * Key Features / The Result / Client Feedback. У кейса в группе все шесть,
 * у услуги — два («Обзор», «Наше решение»).
 *
 * В список попадают только заполненные блоки. Аргумент — сама группа story
 * или getter от неё (computed), например () => service.value.story.
 *
 * Note: computed / toValue — Nuxt auto-imports.
 */
export type StoryKey = 'overview' | 'challenge' | 'solution' | 'features' | 'result' | 'feedback'

/** Форматированный текст (Lexical) блока — тот же тип у услуги и у кейса */
export type StoryValue = NonNullable<Project['story']>[StoryKey]

export interface StoryBlock {
  key: StoryKey
  heading: string
  content: StoryValue
}

type StorySource = Partial<Record<StoryKey, unknown>> | null | undefined

const STORY_BLOCKS: { key: StoryKey, heading: string }[] = [
  { key: 'overview', heading: 'Обзор' },
  { key: 'challenge', heading: 'Задача' },
  { key: 'solution', heading: 'Наше решение' },
  { key: 'features', heading: 'Ключевые особенности' },
  { key: 'result', heading: 'Результат' },
  { key: 'feedback', heading: 'Отзыв клиента' },
]

// В форматированном тексте есть хоть одна буква: пустой абзац, который
// оставляет редактор, заполненным блоком не считается. Значение поля —
// состояние редактора, узлы лежат в root.children
const richHasText = (value: unknown): boolean => {
  const node = value as { text?: unknown, children?: unknown[], root?: unknown } | null | undefined
  if (!node || typeof node !== 'object') return false
  if (typeof node.text === 'string' && node.text.trim()) return true
  if (node.root) return richHasText(node.root)
  return (node.children ?? []).some(richHasText)
}

export function useStoryBlocks(story: MaybeRefOrGetter<StorySource>) {
  return computed<StoryBlock[]>(() =>
    STORY_BLOCKS.flatMap(({ key, heading }) => {
      const content = toValue(story)?.[key]
      // richHasText — не type guard: непустое значение приводим к типу блока
      return richHasText(content) ? [{ key, heading, content: content as StoryValue }] : []
    }),
  )
}
