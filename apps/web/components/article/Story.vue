<script setup lang="ts">
import type { StoryBlock } from '~/composables/useStoryBlocks'

/**
 * ArticleStory — описание страницы-«статьи» (услуга, кейс): блоки «заголовок +
 * форматированный текст» в две колонки, как описание проекта у референса
 * (primedecor.framer.website). Набор и порядок блоков задаёт страница
 * (useStoryBlocks) — пустые в список не попадают.
 *
 * Блок «Отзыв клиента» набран курсивом, как цитата у референса.
 *
 * Цвета и кегли приходят переменными со страницы (.article-page — main.css:
 * --article-*).
 */
defineProps<{
  /** Блоки описания — только заполненные, в порядке страницы */
  blocks: StoryBlock[]
  /** Назначение секции для скринридеров: «Об услуге», «О проекте» */
  label?: string
}>()

const headingId = useId()
</script>

<template>
  <section
    v-if="blocks.length"
    class="story container-article"
    :aria-label="label"
  >
    <div class="story-grid">
      <section
        v-for="(block, i) in blocks"
        :key="block.key"
        class="story-cell"
        :class="{ 'story-cell--feedback': block.key === 'feedback' }"
        :aria-labelledby="`${headingId}-${block.key}`"
        data-reveal
        :style="{ '--reveal-delay': `${(i % 2) * 90}ms` }"
      >
        <h2
          :id="`${headingId}-${block.key}`"
          class="story-heading"
        >
          {{ block.heading }}
        </h2>
        <RichTextRenderer
          :content="block.content"
          class="story-text"
        />
      </section>
    </div>
  </section>
</template>

<style scoped>
.story {
  padding-top: var(--article-block-gap, 2.5rem);
}

/* Сетка блоков: одна колонка на телефоне, две — от планшета */
.story-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: var(--article-row-gap, 2.5rem);
}
@media (min-width: 768px) {
  .story-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: var(--article-col-gap, 1.5rem);
  }
}

.story-cell {
  min-width: 0;
}

.story-heading {
  margin: 0;
  font-size: var(--article-h, 1.25rem);
  font-weight: 500;
  line-height: 1.25;
}

/* Текст блока — из редактора (Lexical) */
.story-text {
  margin-top: 1.25rem;
  font-size: var(--article-text, 1.25rem);
  font-weight: 500;
  line-height: var(--article-leading, 1.4);
  color: var(--article-muted, var(--color-ink-muted));
}
/* Вложенный рендер (абзац внутри пункта списка) не сбивает кегль, интерлиньяж
   и цвет блока */
.story-text :deep(.prose-content) {
  font-size: inherit;
  line-height: inherit;
  color: inherit;
}

/* Пункты списка — с точкой-маркером в цвет акцента. Нумерованный список
   сохраняет свои цифры: у него меняется только цвет маркера */
.story-text :deep(ul) {
  padding-left: 1.5rem;
  list-style: none;
}
.story-text :deep(ul > li) {
  position: relative;
}
.story-text :deep(ul > li)::before {
  content: "";
  position: absolute;
  top: 0.62em;
  left: -1.5rem;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background-color: var(--color-accent-deep);
}
.story-text :deep(ol) {
  padding-left: 1.5rem;
  list-style: decimal;
}
.story-text :deep(ol > li)::marker {
  color: var(--color-accent-deep);
}

/* Отзыв клиента — курсивом, как цитата у референса */
.story-cell--feedback .story-text {
  font-style: italic;
  font-weight: 400;
}
</style>
