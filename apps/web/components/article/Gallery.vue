<script setup lang="ts">
import type { Media } from '#shared/types/payload'

/** Кадр галереи: картинка из CMS, необязательные подпись и тип */
export interface ArticleGalleryItem {
  id?: string | null
  image: number | Media
  caption?: string | null
  type?: string | null
}

/**
 * ArticleGallery — коллекция картинок с заголовком на странице-«статье»
 * (услуга, кейс): фотографии, эскизы и визуализации сеткой в две колонки.
 *
 * Стоит на месте Before / After у референса (primedecor.framer.website,
 * страница проекта) и держит его пропорции: кадры одного формата 608 × 450,
 * между ними 64 px. Подпись у кадра необязательна — выводится под ним,
 * когда заполнена в CMS.
 *
 * Тип кадра (у кейса) — плашкой в углу картинки: «До», «План»,
 * «3D-визуализация». «После» — тип по умолчанию, плашкой не выделяется.
 *
 * Цвета и кегли приходят переменными со страницы (.article-page — main.css:
 * --article-*); здесь — только запасные значения.
 */
const props = defineProps<{
  title: string
  items?: ArticleGalleryItem[] | null
  /** alt для картинки без подписи */
  alt?: string
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
const headingId = useId()

const typeLabels: Record<string, string> = {
  before: 'До',
  render: '3D-визуализация',
  plan: 'План',
}

/* Кадры в порядке CMS; картинка с оборвавшейся связью в сетку не попадает */
const slides = computed(() =>
  (props.items ?? []).flatMap((item, index) => {
    const media = populated(item.image)
    if (!media?.url) return []
    return [
      {
        key: item.id ?? `gallery-${index}`,
        src: media.url.startsWith('http') ? media.url : `${payloadBase}${media.url}`,
        alt: item.caption || media.alt || props.alt || '',
        caption: item.caption || '',
        tag: typeLabels[item.type ?? ''] ?? '',
      },
    ]
  }),
)
</script>

<template>
  <section
    v-if="slides.length"
    class="gallery container-article"
    :aria-labelledby="headingId"
  >
    <h2
      :id="headingId"
      class="gallery-heading"
      data-reveal
    >
      {{ title }}
    </h2>

    <div class="gallery-grid">
      <figure
        v-for="(slide, i) in slides"
        :key="slide.key"
        class="gallery-item"
        data-reveal
        :style="{ '--reveal-delay': `${(i % 2) * 100}ms` }"
      >
        <div class="gallery-frame">
          <NuxtImg
            :src="slide.src"
            :alt="slide.alt"
            sizes="90vw md:44vw lg:46vw 2xl:608px"
            format="webp"
            decoding="async"
            class="gallery-img"
          />
          <span
            v-if="slide.tag"
            class="gallery-tag"
          >
            {{ slide.tag }}
          </span>
        </div>
        <figcaption
          v-if="slide.caption"
          class="gallery-caption"
        >
          {{ slide.caption }}
        </figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.gallery {
  padding-top: var(--article-block-gap, 2.5rem);
}

.gallery-heading {
  margin: 0 0 1.25rem;
  font-size: var(--article-h, 1.25rem);
  font-weight: 500;
  line-height: 1.25;
}

/* Одна колонка на телефоне, две — от планшета */
.gallery-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}
@media (min-width: 768px) {
  .gallery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2.5rem;
  }
}
@media (min-width: 1024px) {
  .gallery-grid {
    gap: 4rem;
  }
}

.gallery-item {
  margin: 0;
  min-width: 0;
}

/* Кадр одного формата — как у референса (608 × 450) */
.gallery-frame {
  position: relative;
  aspect-ratio: 608 / 450;
  overflow: hidden;
  background-color: var(--color-surface-alt);
}
.gallery-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Плашка типа кадра — крем-чип в верхнем углу картинки */
.gallery-tag {
  position: absolute;
  top: 1rem;
  left: 1rem;
  padding: 0.375rem 0.875rem;
  border-radius: var(--radius-pill);
  background-color: color-mix(in srgb, var(--color-surface) 92%, transparent);
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--color-ink);
  backdrop-filter: blur(4px);
}

.gallery-caption {
  margin: 0.75rem 0 0;
  font-size: var(--text-small);
  line-height: 1.4;
  color: var(--article-muted, var(--color-ink-muted));
}
</style>
