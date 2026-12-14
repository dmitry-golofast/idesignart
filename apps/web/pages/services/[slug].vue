<script setup lang="ts">
import { computed } from 'vue'
import type { Service } from '#shared/types/payload'

/**
 * /services/[slug] — посадочная страница услуги.
 *
 * Оформление — по странице проекта на референсе (primedecor.framer.website):
 * хиро с фото → описание из двух блоков («Обзор», «Наше решение») в две
 * колонки → коллекция картинок → стоимость и заявка → «Другие проекты».
 * Секции и общие мерки страницы (.article-page) — те же, что на странице
 * кейса (/portfolio/[slug]): components/article.
 */
const route = useRoute()
const slug = route.params.slug as string

const { data, error } = await useService(slug)

if (error.value || !data.value?.docs?.length) {
  throw createError({ statusCode: 404, statusMessage: 'Услуга не найдена', fatal: true })
}

// После throw выше — docs гарантированно есть. Явный тип снимает undefined.
const service = computed<Service>(() => data.value!.docs[0]!)

// Связи Payload сужает автоимпортируемый populated() из utils/payload.ts.
// heroImage заполнен не у всех услуг — без него берём cardImage (есть у каждой)
const heroImage = computed(() =>
  populated(service.value.heroImage) ?? populated(service.value.cardImage),
)
const relatedProjects = computed(() =>
  (service.value.relatedProjects ?? [])
    .map(p => populated(p))
    .filter((p): p is NonNullable<typeof p> => p !== null),
)

useSeo({
  title: service.value.meta?.title || service.value.title,
  description: service.value.meta?.description || service.value.shortDescription,
  image: heroImage.value?.url ?? undefined,
  noindex: service.value.meta?.noindex ?? false,
  type: 'website',
})

/* ---------- описание услуги ---------- */
// Два блока группы «Описание услуги» — «Обзор» и «Наше решение» — идут в две
// колонки; показываются только заполненные
const storyBlocks = useStoryBlocks(() => service.value.story)

/* ---------- стоимость ---------- */
const priceLabel = computed(() =>
  service.value.pricing?.priceFrom
    ? new Intl.NumberFormat('ru-RU').format(service.value.pricing.priceFrom)
    : '',
)
const unitLabel = computed(() => {
  const unit = service.value.pricing?.unit
  return unit === 'sqm' ? 'м²' : unit === 'project' ? 'проект' : unit ?? ''
})
</script>

<template>
  <article class="article-page">
    <!-- Хиро: заголовок, подзаголовок и фото -->
    <ArticleHero
      :title="service.heroHeadline || service.title"
      :subtitle="service.heroSubheadline"
      :image="heroImage"
    />

    <!-- Описание услуги: «Обзор» и «Наше решение» в две колонки -->
    <ArticleStory
      :blocks="storyBlocks"
      label="Об услуге"
    />

    <!-- Коллекция картинок с заголовком -->
    <ArticleGallery
      :title="service.galleryTitle || 'Примеры работ'"
      :items="service.gallery"
      :alt="service.title"
    />

    <!-- Стоимость и заявка -->
    <ArticleCta heading="Стоимость">
      <p
        v-if="priceLabel"
        class="pricing-value"
      >
        от {{ priceLabel }} ₽
        <span
          v-if="unitLabel"
          class="pricing-unit"
        >
          / {{ unitLabel }}
        </span>
      </p>
      <p
        v-else
        class="pricing-value pricing-value--soft"
      >
        Рассчитем стоимость под ваш объект
      </p>
      <p
        v-if="service.pricing?.note"
        class="pricing-note"
      >
        {{ service.pricing.note }}
      </p>
    </ArticleCta>

    <!-- Другие проекты -->
    <ArticleMoreProjects
      v-if="relatedProjects.length"
      :projects="relatedProjects"
    />
  </article>
</template>

<style scoped>
/* Только содержание панели стоимости — рамку панели задаёт ArticleCta */
.pricing-value {
  margin: 1rem 0 0;
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--color-ink);
}
.pricing-value--soft {
  font-size: 1.375rem;
  font-weight: 500;
  line-height: 1.35;
  letter-spacing: 0;
  color: var(--article-muted);
}
.pricing-unit {
  font-size: 1rem;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--article-muted);
}
.pricing-note {
  margin: 0.75rem 0 0;
  font-size: 1rem;
  line-height: 1.5;
  color: var(--article-muted);
}
</style>
