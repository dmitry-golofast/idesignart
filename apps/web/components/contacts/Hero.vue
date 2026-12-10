<script setup lang="ts">
import type { Media } from '#shared/types/payload'

/**
 * ContactsHero — шапка страницы контактов: крупный заголовок и подзаголовок
 * у правого края (оба выровнены по нижней строке), под ними — фото на всю
 * ширину контейнера, 16:9, без скруглений.
 *
 * Раскладка и кегли — как у «Get in touch» на референсе
 * (primedecor.framer.website, страница /contact); надзаголовка над заголовком
 * нет, отступ от шапки сайта — как на странице услуги.
 *
 * Фото — из CMS (Настройки → «Страница контактов»). Пока оно не выбрано —
 * статичный кадр /images/contact/bg.webp, и страница выглядит собранной.
 * Цвета приглушённого текста приходят переменными со страницы (--ct-muted);
 * здесь — только запасные значения.
 */
defineProps<{
  title: string
  subtitle?: string | null
  image?: Media | null
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
</script>

<template>
  <header class="hero container-article">
    <div class="hero-top">
      <h1 class="hero-heading" data-reveal>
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

    <!-- alt — описание кадра из медиатеки; у файлов без описания — заголовок
         страницы: фото стоит под ним и продолжает его -->
    <figure
      class="hero-media"
      data-reveal="fade"
      style="--reveal-delay: 160ms"
    >
      <!-- sizes — только префиксный синтаксис nuxt/image: кадр не шире
           контейнера статьи (1280px) -->
      <NuxtImg
        v-if="image?.url"
        :src="image.url.startsWith('http') ? image.url : `${payloadBase}${image.url}`"
        :alt="image.alt || title"
        :width="image.width ?? undefined"
        :height="image.height ?? undefined"
        sizes="100vw 2xl:1280px"
        format="webp"
        preload
        class="hero-img"
      />
      <img
        v-else
        src="/images/contact/bg.webp"
        alt=""
        width="1672"
        height="941"
        class="hero-img"
        decoding="async"
      />
    </figure>
  </header>
</template>

<style scoped>
/* Отступ от шапки сайта — как на странице услуги (шапка стоит над страницей
   в потоке): 32px на телефоне, дальше 5vw ширины, но не больше 80px */
.hero {
  padding-top: clamp(2rem, 5vw, 5rem);
}

/* ---------- заголовок и подзаголовок ---------- */
/* На телефоне — друг над другом; от планшета — заголовок слева, подзаголовок
   прижат вправо, по нижней строке заголовка */
.hero-top {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.5rem;
}
@media (min-width: 768px) {
  .hero-top {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    gap: 2rem;
  }
}

/* Заголовок занимает всё место слева от подзаголовка: длинная строка
   («Свяжитесь с нами») на десктопе умещается в одну строку, как у референса.
   Кегль — как у заголовка у референса: 44 → 48 → 80px, капсом. На планшете
   строка делится с подзаголовком (347px) — при 60px длинное слово не
   помещалось и рвалось посреди. Слова не разрываются; строки балансируются:
   «Свяжитесь / С нами» */
.hero-heading {
  flex: 1 1 auto;
  min-width: 0;
  max-width: 100%;
  margin: 0;
  font-size: 2.75rem;
  line-height: 1.1;
  text-transform: uppercase;
  overflow-wrap: normal;
  text-wrap: balance;
}
@media (min-width: 768px) {
  .hero-heading {
    font-size: 3rem;
  }
}
@media (min-width: 1200px) {
  .hero-heading {
    font-size: 5rem;
  }
}

.hero-sub {
  max-width: 21.7rem; /* 347px — две строки, как у референса */
  margin: 0;
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.4;
  text-transform: uppercase;
  color: var(--ct-muted, var(--color-ink-muted));
}

/* ---------- фото ---------- */
.hero-media {
  aspect-ratio: 16 / 9;
  margin: 2.5rem 0 0;
  overflow: hidden;
  background-color: var(--color-surface-alt);
}
@media (min-width: 768px) {
  .hero-media {
    margin-top: 4rem;
  }
}
.hero-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
</style>
