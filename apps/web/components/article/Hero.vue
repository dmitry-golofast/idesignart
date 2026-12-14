<script setup lang="ts">
import type { Media } from '#shared/types/payload'

/**
 * ArticleHero — хиро страницы-«статьи» (услуга, кейс): заголовок и
 * подзаголовок, крупное фото и строка полей под ним (как Client / Location /
 * Service / … на референсе — primedecor.framer.website, страница проекта).
 * Строка полей — только у кейса; у услуги под фото сразу идёт описание.
 *
 * Заголовок стоит слева, подзаголовок — у правого края, и оба выровнены по
 * нижней строке. Фото — на всю ширину контейнера, 16:9, без скруглений.
 * Под фото — строка полей: подпись сверху, значение под ней.
 *
 * Цвета и кегли приглушённого текста приходят переменными со страницы
 * (.article-page — main.css: --article-muted, --article-*); здесь — только
 * запасные значения.
 */
defineProps<{
  title: string
  subtitle?: string | null
  /** Фото из CMS: у услуги — heroImage, а если его нет — cardImage; у кейса — coverImage */
  image?: Media | null
  /** Строка полей под фото — только заполненные */
  facts?: { label: string, value: string }[]
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
</script>

<template>
  <header class="hero container-article">
    <div class="hero-top">
      <h1 class="hero-title" data-reveal>
        {{ title }}
      </h1>
      <p
        v-if="subtitle"
        class="hero-sub"
        data-reveal="fade"
        style="--reveal-delay: 120ms"
      >
        {{ subtitle }}
      </p>
    </div>

    <!-- alt — название страницы: alt у файлов в медиатеке не заполнен -->
    <figure
      v-if="image?.url"
      class="hero-media"
      data-reveal="fade"
      style="--reveal-delay: 160ms"
    >
      <NuxtImg
        :src="image.url.startsWith('http') ? image.url : `${payloadBase}${image.url}`"
        :alt="title"
        sizes="100vw 2xl:1280px"
        format="webp"
        preload
        class="hero-img"
      />
    </figure>

    <dl
      v-if="facts?.length"
      class="hero-facts"
      :class="{ 'hero-facts--spread': facts.length >= 5 }"
      data-reveal="fade"
      style="--reveal-delay: 240ms"
    >
      <div
        v-for="fact in facts"
        :key="fact.label"
        class="hero-fact"
      >
        <dt>{{ fact.label }}</dt>
        <dd>{{ fact.value }}</dd>
      </div>
    </dl>
  </header>
</template>

<style scoped>
.hero {
  /* Отступ от шапки сайта — она стоит над страницей в потоке */
  padding-top: clamp(2rem, 5vw, 5rem);
}

/* ---------- заголовок и подзаголовок ---------- */
/* На телефоне — друг над другом; от планшета — в одну строку, как у референса */
.hero-top {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25rem;
  margin-bottom: 2.5rem;
}
@media (min-width: 768px) {
  .hero-top {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1.5rem 2rem;
  }
}
@media (min-width: 1024px) {
  .hero-top {
    margin-bottom: 3rem;
  }
}

/* Кегль — как у заголовка проекта на референсе: 44 → 60 → 80 px */
.hero-title {
  max-width: 46rem;
  margin: 0;
  font-size: 2.75rem;
  line-height: 1.1;
}
@media (min-width: 768px) {
  .hero-title {
    font-size: 3.75rem;
  }
}
@media (min-width: 1024px) {
  .hero-title {
    font-size: clamp(3.75rem, 6.25vw, 5rem);
  }
}

.hero-sub {
  max-width: 19rem;
  margin: 0 0 0.4rem;
  font-size: var(--article-text, 1.25rem);
  font-weight: 500;
  line-height: var(--article-leading, 1.4);
  color: var(--article-muted, var(--color-ink-muted));
}

/* ---------- фото ---------- */
.hero-media {
  aspect-ratio: 16 / 9;
  margin: 0;
  overflow: hidden;
  background-color: var(--color-surface-alt);
}
.hero-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* ---------- строка полей ---------- */
/* Как у референса: две колонки на телефоне, три на планшете. На десктопе все
   поля идут в одну строку, и ширина каждого — по его значению: так длинное
   значение («Планировочные решения») не переносится и не прилипает к соседней
   подписи, а промежутки между полями одинаковые */
.hero-facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.5rem 1rem;
  /* Отступ от фото — на строке полей: без неё хиро заканчивается фото, и до
     следующей части страницы остаётся обычный отступ между частями */
  margin: 2.5rem 0 0;
}
@media (min-width: 768px) {
  .hero-facts {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 2.5rem 1.25rem;
  }
}
@media (min-width: 1024px) {
  .hero-facts {
    margin-top: 3rem;
  }
}
@media (min-width: 1200px) {
  .hero-facts {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem 3rem;
  }
  /* Поле — по ширине своего значения и не сжимается: длинное значение не
     переносится внутри узкой колонки. Не хватает места в строке — сначала
     уменьшаются промежутки, затем лишнее поле переходит на другую строку */
  .hero-fact {
    flex: 0 0 auto;
    max-width: 100%;
  }
  .hero-fact dt {
    white-space: nowrap;
  }
  /* Полный набор полей (пять и больше) расходится по всей строке с равными
     промежутками — вместо равных колонок у референса: их ширина у нас
     зависит от значения */
  .hero-facts--spread {
    justify-content: space-between;
    gap: 1.5rem 1rem;
  }
}
.hero-fact {
  min-width: 0;
}
.hero-fact dt {
  font-size: var(--article-text, 1.25rem);
  font-weight: 500;
  line-height: var(--article-leading, 1.4);
  color: var(--article-muted, var(--color-ink-muted));
}
.hero-fact dd {
  margin: 0.5rem 0 0;
  font-size: var(--article-text, 1.25rem);
  font-weight: 500;
  line-height: 1.35;
  color: var(--color-ink);
  overflow-wrap: break-word;
  /* Длинное значение переносится ровно — строки примерно одной длины */
  text-wrap: balance;
}
@media (min-width: 768px) {
  .hero-fact dd {
    font-size: 1.375rem;
  }
}
@media (min-width: 1024px) {
  .hero-fact dd {
    font-size: 1.5rem;
  }
}
</style>
