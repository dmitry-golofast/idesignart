<script setup lang="ts">
import type { Project } from '#shared/types/payload'

/**
 * ArticleMoreProjects — «Другие проекты» внизу страницы-«статьи» (услуга,
 * кейс): большие карточки проектов в две колонки.
 *
 * Размер и вид — как у «More projects» на референсе (primedecor.framer.website,
 * страница проекта): по центру строка-надзаголовок и крупный заголовок, под
 * ними сетка с шагом 24 px. Карточка — портретное фото 628 × 720 на тауп-
 * подложке и подпись под ним: слева название и описание, справа категория и
 * год. Углы прямые, без теней.
 *
 * При наведении на фото появляется затемнение и белая бегущая строка
 * «Смотреть проект» — тоже как у референса. На касании наведения нет, поэтому
 * строка показывается только устройствам с мышью (hover: hover).
 *
 * Цвета и кегли приходят переменными со страницы (.article-page — main.css:
 * --article-*); здесь — только запасные значения.
 */
const props = defineProps<{
  projects: Project[]
  title?: string
  eyebrow?: string
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
const headingId = useId()

const titleText = computed(() => props.title?.trim() || 'Другие проекты')
const eyebrowText = computed(() => props.eyebrow?.trim() || 'Портфолио')

/* Категория для подписи: первая категория проекта из CMS, нет её — тип
   объекта из параметров проекта */
const propertyLabels: Record<string, string> = {
  apartment: 'Квартиры',
  house: 'Частные дома',
  office: 'Коммерческие',
  retail: 'Коммерческие',
  hospitality: 'HoReCa',
  other: 'Другой объект',
}
const categoryOf = (project: Project) => {
  const first = populated(project.categories?.[0] ?? null)
  if (first?.title) return first.title
  const pt = project.details?.propertyType
  return pt ? (propertyLabels[pt] ?? pt) : ''
}

const coverUrl = (project: Project) => {
  const cover = populated(project.coverImage)
  if (!cover?.url) return ''
  return cover.url.startsWith('http') ? cover.url : `${payloadBase}${cover.url}`
}

/* Кадры: проект без обложки в сетку не попадает */
const cards = computed(() =>
  props.projects.flatMap((project) => {
    const cover = coverUrl(project)
    if (!cover) return []
    return [
      {
        key: project.id,
        project,
        cover,
        coverAlt: populated(project.coverImage)?.alt || project.title,
        category: categoryOf(project),
        year: project.details?.year || '',
      },
    ]
  }),
)

/* Бегущая строка: половина ленты — двенадцать повторов подряд (шире самого
   широкого кадра). Лента прокручивается ровно на половину — вторая половина
   встаёт на место первой, шов не виден */
const bandItems = Array.from({ length: 12 }, (_, i) => i)
</script>

<template>
  <section
    v-if="cards.length"
    class="more"
    :aria-labelledby="headingId"
  >
    <div class="container-article">
      <p
        class="more-eyebrow"
        data-reveal="fade"
      >
        {{ eyebrowText }}
      </p>
      <h2
        :id="headingId"
        class="more-title"
        data-reveal
      >
        {{ titleText }}
      </h2>

      <ul class="more-grid">
        <li
          v-for="card in cards"
          :key="card.key"
          class="more-item"
        >
          <NuxtLink
            :to="`/portfolio/${card.project.slug}`"
            class="card"
            :aria-label="`Открыть проект ${card.project.title}`"
            data-reveal
          >
            <div class="card-media">
              <NuxtImg
                :src="card.cover"
                :alt="card.coverAlt"
                sizes="90vw md:92vw lg:47vw 2xl:628px"
                format="webp"
                decoding="async"
                class="card-img"
              />
              <!-- Затемнение и бегущая строка — только при наведении -->
              <span
                class="card-shade"
                aria-hidden="true"
              />
              <span
                class="card-band"
                aria-hidden="true"
              >
                <span class="card-band-track">
                  <span
                    v-for="half in 2"
                    :key="half"
                    class="card-band-half"
                  >
                    <span
                      v-for="i in bandItems"
                      :key="i"
                      class="card-band-item"
                    >
                      Смотреть проект
                      <UIcon
                        name="i-lucide-arrow-up-right"
                        class="card-band-icon"
                      />
                    </span>
                  </span>
                </span>
              </span>
            </div>

            <div class="card-caption">
              <div class="card-main">
                <h3 class="card-title">
                  {{ card.project.title }}
                </h3>
                <p
                  v-if="card.project.excerpt"
                  class="card-text"
                >
                  {{ card.project.excerpt }}
                </p>
              </div>
              <div
                v-if="card.category || card.year"
                class="card-meta"
              >
                <p v-if="card.category">
                  {{ card.category }}
                </p>
                <p v-if="card.year">
                  {{ card.year }}
                </p>
              </div>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* ---------- секция ---------- */
.more {
  padding-block: 3.75rem;
}
@media (min-width: 768px) {
  .more {
    padding-block: 5rem 1.875rem;
  }
}
@media (min-width: 1024px) {
  .more {
    padding-block: 7.5rem;
  }
}

.more-eyebrow {
  margin: 0 0 1.125rem;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  text-align: center;
  text-transform: uppercase;
  color: var(--article-muted, var(--color-ink-muted));
}

/* Кегль — как у заголовка «More projects» на референсе: 44 → 60 → 80 px */
.more-title {
  margin: 0 0 2.5rem;
  font-size: 2.75rem;
  line-height: 1.1;
  text-align: center;
}
@media (min-width: 768px) {
  .more-title {
    margin-bottom: 5.25rem;
    font-size: 3.75rem;
  }
}
@media (min-width: 1024px) {
  .more-title {
    font-size: clamp(3.75rem, 6.25vw, 5rem);
  }
}

/* ---------- сетка ---------- */
.more-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
@media (min-width: 1024px) {
  .more-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4rem 1.5rem;
  }
}
.more-item {
  min-width: 0;
}

/* ---------- карточка ---------- */
.card {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--color-surface-alt);
  color: var(--color-ink);
  text-decoration: none;
}

/* Портретный кадр референса: 628 × 720 */
.card-media {
  position: relative;
  aspect-ratio: 628 / 720;
  overflow: hidden;
  background-color: var(--color-line);
}
.card-img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Затемнение при наведении — 30 % чёрного, как у референса */
.card-shade {
  position: absolute;
  inset: 0;
  background-color: rgb(0 0 0 / 0.3);
  opacity: 0;
  transition: opacity 0.4s var(--ease-out);
}

/* Бегущая строка по середине кадра: белая полоса 40 px, внутри — лента
   «Смотреть проект ↗». Видна только при наведении */
.card-band {
  position: absolute;
  inset-inline: 0;
  top: 50%;
  display: flex;
  align-items: center;
  height: 2.5rem;
  overflow: hidden;
  transform: translateY(-50%);
  background-color: var(--color-surface);
  opacity: 0;
  transition: opacity 0.4s var(--ease-out);
}
.card-band-track {
  display: flex;
  flex: none;
  /* ~85 px/с — как у референса. Идёт только при наведении: скрытая лента
     не должна крутиться в фоне */
  animation: more-band-run 19s linear infinite;
  animation-play-state: paused;
}
.card-band-half {
  display: flex;
  flex: none;
  align-items: center;
  gap: 1rem;
  padding-inline-end: 1rem;
}
.card-band-item {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  color: var(--color-accent-deep);
}
.card-band-icon {
  width: 0.6875rem;
  height: 0.6875rem;
}
@keyframes more-band-run {
  to {
    transform: translateX(-50%);
  }
}

@media (hover: hover) {
  .card:hover .card-shade,
  .card:focus-visible .card-shade,
  .card:hover .card-band,
  .card:focus-visible .card-band {
    opacity: 1;
  }
  .card:hover .card-band-track,
  .card:focus-visible .card-band-track {
    animation-play-state: running;
  }
}
/* Без анимации строка остаётся на месте — просто видна при наведении */
@media (prefers-reduced-motion: reduce) {
  .card-band-track {
    animation: none;
  }
}

/* ---------- подпись ---------- */
.card-caption {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.5rem;
  min-height: 7.5rem;
  padding: 1rem;
}
@media (min-width: 768px) {
  .card-caption {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
    gap: 2.5rem;
  }
}
.card-main {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}
.card-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.33;
}
@media (min-width: 768px) {
  .card-title {
    font-size: 1.375rem;
  }
}
@media (min-width: 1024px) {
  .card-title {
    font-size: 1.5rem;
  }
}
.card-text {
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.5;
  color: var(--article-muted, var(--color-ink-muted));
}

.card-meta {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 0.5rem;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--article-muted, var(--color-ink-muted));
}
.card-meta p {
  margin: 0;
}
@media (min-width: 768px) {
  .card-meta {
    width: 12.5rem;
    text-align: right;
  }
}
</style>
