<script setup lang="ts">
import type { Post } from '#shared/types/payload'

/**
 * ArticleBody — текст страницы-«статьи» (статья блога): форматированный
 * текст из редактора (Lexical) одной колонкой по центру страницы.
 *
 * Как статья на референсе (primedecor.framer.website, /blog/*): колонка
 * 630 px — мера строки та же, что у колонки описания услуги и кейса
 * (ArticleStory); кегли и цвет текста — тоже (переменные --article-*).
 * В отличие от описания текст идёт в одну колонку: статья читается сверху
 * вниз, без перехода из колонки в колонку.
 *
 * Заголовки внутри текста: h1–h2 — кегль заголовков блоков описания
 * (--article-h), h3 — как названия карточек проектов (ArticleMoreProjects),
 * h4 — кеглем текста. Отступы между блоками — из рендерера.
 *
 * Цвета и кегли приходят переменными со страницы (.article-page — main.css:
 * --article-*); здесь — только запасные значения.
 */
defineProps<{
  /** Форматированный текст (Lexical) — content статьи */
  content: Post['content']
}>()
</script>

<template>
  <section class="body container-article">
    <div class="body-column">
      <RichTextRenderer
        :content="content"
        class="body-text"
      />
    </div>
  </section>
</template>

<style scoped>
.body {
  padding-top: var(--article-block-gap, 2.5rem);
}

/* ---------- колонка текста ---------- */
/* 630 px по центру — как у статьи на референсе; уже контейнера — во всю
   ширину */
.body-column {
  max-width: 630px;
  margin-inline: auto;
}

.body-text {
  font-size: var(--article-text, 1.25rem);
  font-weight: 500;
  line-height: var(--article-leading, 1.4);
  color: var(--article-muted, var(--color-ink-muted));
}
/* Вложенный рендер (абзац внутри пункта списка) не сбивает кегль,
   интерлиньяж и цвет текста */
.body-text :deep(.prose-content) {
  font-size: inherit;
  line-height: inherit;
  color: inherit;
}

/* ---------- заголовки ---------- */
.body-text :deep(h1),
.body-text :deep(h2) {
  font-size: var(--article-h, 1.25rem);
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: -0.02em;
}
.body-text :deep(h3) {
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.33;
}
@media (min-width: 768px) {
  .body-text :deep(h3) {
    font-size: 1.375rem;
  }
}
@media (min-width: 1024px) {
  .body-text :deep(h3) {
    font-size: 1.5rem;
  }
}
.body-text :deep(h4) {
  font-size: inherit;
  font-weight: 600;
  line-height: inherit;
}
/* Первый блок текста — без отступа сверху */
.body-text :deep(h1:first-child),
.body-text :deep(h2:first-child),
.body-text :deep(h3:first-child),
.body-text :deep(h4:first-child) {
  margin-top: 0;
}

/* ---------- списки ---------- */
/* Пункты списка — с точкой-маркером в цвет акцента, как в описании услуги
   и кейса. Нумерованный список сохраняет свои цифры: у него меняется только
   цвет маркера */
.body-text :deep(ul) {
  padding-left: 1.5rem;
  list-style: none;
}
.body-text :deep(ul > li) {
  position: relative;
}
.body-text :deep(ul > li)::before {
  content: "";
  position: absolute;
  top: 0.62em;
  left: -1.5rem;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background-color: var(--color-accent-deep);
}
.body-text :deep(ol) {
  padding-left: 1.5rem;
  list-style: decimal;
}
.body-text :deep(ol > li)::marker {
  color: var(--color-accent-deep);
}

/* ---------- цитата ---------- */
/* Курсивом и обычным начертанием — как «Отзыв клиента» в описании кейса;
   hairline слева отделяет цитату от текста */
.body-text :deep(blockquote) {
  padding: 0 0 0 1.5rem;
  border-left: 1px solid var(--color-line);
  font-size: inherit;
  font-style: italic;
  font-weight: 400;
  line-height: inherit;
  color: var(--article-muted, var(--color-ink-muted));
}

/* ---------- картинки ---------- */
/* Кадр с прямыми углами — как фото в хиро и галерее; подпись — как подпись
   кадра галереи */
.body-text :deep(figure img) {
  border-radius: 0;
}
.body-text :deep(figcaption) {
  margin: 0.75rem 0 0;
  font-size: var(--text-small);
  line-height: 1.4;
  color: var(--article-muted, var(--color-ink-muted));
}
</style>
