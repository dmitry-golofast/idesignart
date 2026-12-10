<script setup lang="ts">
import { computed } from 'vue'
import type { Service } from '#shared/types/payload'

/**
 * /services/[slug] — посадочная страница услуги.
 *
 * Оформление — по странице проекта на референсе (primedecor.framer.website):
 * хиро с фото и строкой полей под ним → описание из шести блоков в две
 * колонки → коллекция картинок → стоимость и заявка → «Другие проекты».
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

const headingId = useId()

/* ---------- строка полей под фото в хиро ---------- */
// Показываются только заполненные; «Услуга» без своего значения — название
// услуги
const facts = computed(() => {
  const f = service.value.heroFacts
  const all = [
    { label: 'Клиент', value: f?.client },
    { label: 'Локация', value: f?.location },
    { label: 'Услуга', value: f?.service || service.value.title },
    { label: 'Тип проекта', value: f?.projectType },
    { label: 'Год реализации', value: f?.year },
    { label: 'Бюджет', value: f?.budget },
  ]
  return all.flatMap(({ label, value }) => {
    const text = (value ?? '').trim()
    return text ? [{ label, value: text }] : []
  })
})

/* ---------- описание услуги ---------- */
// Шесть блоков группы «Описание услуги» — как описание проекта у референса
// (Overview, The Challenge, Our Solution, Key Features, The Result, Client
// Feedback). Показываются только заполненные
type StoryKey = 'overview' | 'challenge' | 'solution' | 'features' | 'result' | 'feedback'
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

const storyBlocks = computed(() =>
  STORY_BLOCKS.flatMap(({ key, heading }) => {
    const content = service.value.story?.[key]
    return richHasText(content) ? [{ key, heading, content }] : []
  }),
)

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
  <article class="svc">
    <!-- Хиро: заголовок, подзаголовок, фото и строка полей под ним -->
    <ServicesHero
      :title="service.heroHeadline || service.title"
      :subtitle="service.heroSubheadline"
      :image="heroImage"
      :facts="facts"
    />

    <!-- Описание услуги: шесть блоков в две колонки -->
    <section
      v-if="storyBlocks.length"
      class="story container-article"
      aria-label="Об услуге"
    >
      <div class="story-grid">
        <section
          v-for="(block, i) in storyBlocks"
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

    <!-- Коллекция картинок с заголовком -->
    <ServicesGallery
      :title="service.galleryTitle || 'Примеры работ'"
      :items="service.gallery"
      :alt="service.title"
    />

    <!-- Стоимость и заявка -->
    <section
      class="pricing container-article"
      :aria-labelledby="`${headingId}-pricing`"
    >
      <div class="pricing-panel">
        <div class="pricing-info">
          <h2
            :id="`${headingId}-pricing`"
            class="story-heading"
          >
            Стоимость
          </h2>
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
        </div>
        <NuxtLink
          to="/contacts"
          class="btn-lime pricing-cta"
        >
          Оставить заявку
          <UIcon
            name="i-lucide-arrow-right"
            class="h-4 w-4"
            aria-hidden="true"
          />
        </NuxtLink>
      </div>
    </section>

    <!-- Другие проекты -->
    <ServicesMoreProjects
      v-if="relatedProjects.length"
      :projects="relatedProjects"
    />
  </article>
</template>

<style scoped>
/* Общие мерки страницы: кегли и отступы, как у референса на десктопе
   (телефон и планшет — ниже, в media). Ими пользуются и секции-компоненты
   (Hero, Gallery, MoreProjects) — переменные наследуются */
.svc {
  /* Приглушённый текст описания (20 px). ink-muted даёт 4.2:1 на креме —
     ниже AA 4.5:1, поэтому мешаем его с ink: выходит 5.2:1 */
  --svc-muted: color-mix(in srgb, var(--color-ink-muted) 82%, var(--color-ink));
  /* Текст описания — 20 px */
  --svc-text: 1.25rem;
  /* Заголовок блока описания: 20 px */
  --svc-h: 1.25rem;
  /* Интерлиньяж описания — 28 px */
  --svc-leading: 1.4;
  /* Отступ между частями страницы */
  --svc-block-gap: 2.5rem;
  /* Отступы сетки описания */
  --svc-col-gap: 1.5rem;
  --svc-row-gap: 2.5rem;

  /* Длинные строки без пробелов (например, ссылка) переносятся, а не
     растягивают колонку */
  overflow-wrap: anywhere;
}
@media (min-width: 768px) {
  .svc {
    --svc-h: 1.75rem;
    --svc-block-gap: 3.75rem;
    --svc-col-gap: 2.5rem;
    --svc-row-gap: 3.75rem;
  }
}
@media (min-width: 1024px) {
  .svc {
    --svc-h: 2rem;
    --svc-block-gap: 5rem;
    --svc-col-gap: 4rem;
    --svc-row-gap: 5rem;
  }
}

/* ---------- описание ---------- */
.story {
  padding-top: var(--svc-block-gap);
}

/* Сетка блоков: одна колонка на телефоне, две — от планшета */
.story-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: var(--svc-row-gap);
}
@media (min-width: 768px) {
  .story-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: var(--svc-col-gap);
  }
}

.story-cell {
  min-width: 0;
}

.story-heading {
  margin: 0;
  font-size: var(--svc-h);
  font-weight: 500;
  line-height: 1.25;
}

/* Текст блока — из редактора (Lexical) */
.story-text {
  margin-top: 1.25rem;
  font-size: var(--svc-text);
  font-weight: 500;
  line-height: var(--svc-leading);
  color: var(--svc-muted);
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

/* ---------- стоимость ---------- */
.pricing {
  padding-top: var(--svc-block-gap);
}
.pricing-panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: clamp(1.5rem, 3vw, 2.5rem);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface-alt);
}
@media (min-width: 768px) {
  .pricing-panel {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
  }
}
.pricing-info {
  min-width: 0;
}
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
  color: var(--svc-muted);
}
.pricing-unit {
  font-size: 1rem;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--svc-muted);
}
.pricing-note {
  margin: 0.75rem 0 0;
  font-size: 1rem;
  line-height: 1.5;
  color: var(--svc-muted);
}
.pricing-cta {
  flex: none;
  align-self: flex-start;
}
</style>
