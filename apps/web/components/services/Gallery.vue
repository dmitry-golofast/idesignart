<script setup lang="ts">
import type { Service } from '#shared/types/payload'

/**
 * ServicesGallery — коллекция картинок с заголовком на странице услуги:
 * фотографии, эскизы и визуализации сеткой в две колонки.
 *
 * Стоит на месте Before / After у референса (primedecor.framer.website,
 * страница проекта) и держит его пропорции: кадры одного формата 608 × 450,
 * между ними 64 px. Подпись у кадра необязательна — выводится под ним,
 * когда заполнена в CMS.
 *
 * Цвета и кегли приходят переменными со страницы услуги (--svc-*); здесь —
 * только запасные значения.
 */
const props = defineProps<{
  title: string
  items?: Service['gallery']
  /** alt для картинки без подписи */
  alt?: string
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
const headingId = useId()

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
  padding-top: var(--svc-block-gap, 2.5rem);
}

.gallery-heading {
  margin: 0 0 1.25rem;
  font-size: var(--svc-h, 1.25rem);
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

.gallery-caption {
  margin: 0.75rem 0 0;
  font-size: var(--text-small);
  line-height: 1.4;
  color: var(--svc-muted, var(--color-ink-muted));
}
</style>
