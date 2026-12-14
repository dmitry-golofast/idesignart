<script setup lang="ts">
import { computed } from 'vue'
import type { Post } from '#shared/types/payload'

/**
 * /blog/[slug] — страница статьи.
 *
 * Оформление — как у посадочной услуги (/services/[slug]) и кейса
 * (/portfolio/[slug]): хиро с заголовком, анонсом и обложкой → строка полей
 * под фото (категория, дата, время чтения, автор, теги) → текст статьи →
 * панель «Понравилась статья?». Секции и общие мерки страницы
 * (.article-page) — общие, components/article.
 */
const route = useRoute()
const slug = route.params.slug as string

const { data, error } = await usePost(slug)

if (error.value || !data.value?.docs?.length) {
  throw createError({ statusCode: 404, statusMessage: 'Статья не найдена', fatal: true })
}

// После throw выше — docs гарантированно есть.
const post = computed<Post>(() => data.value!.docs[0]!)

// Связи Payload (number | Media / number | User / number | Category) → объекты
const coverImage = computed(() => populated(post.value.coverImage))
const author = computed(() => populated(post.value.author))
// Категории те же, что у проектов; в строке полей показываем первую
const categories = computed(() =>
  (post.value.categories ?? [])
    .map(c => populated(c))
    .filter((c): c is NonNullable<typeof c> => Boolean(c)),
)

// Теги статьи (hasMany-связь с отдельной коллекцией tags) → объекты
const tags = computed(() =>
  (post.value.tags ?? [])
    .map(t => populated(t))
    .filter((t): t is NonNullable<typeof t> => Boolean(t)),
)

useSeo({
  title: post.value.meta?.title || post.value.title,
  description: post.value.meta?.description || post.value.excerpt,
  image: coverImage.value?.url,
  noindex: post.value.meta?.noindex ?? false,
  type: 'article',
  publishedTime: post.value.publishedAt,
  modifiedTime: post.value.updatedAt,
  author: author.value?.name,
})

const config = useRuntimeConfig()
const payloadBase = config.public.payloadApiUrl as string

function imgUrl(url?: string) {
  if (!url) return ''
  return url.startsWith('http') ? url : `${payloadBase}${url}`
}

function formatDate(date?: string | null) {
  if (!date) return ''
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date))
}

/* ---------- строка полей под обложкой ---------- */
// Показываются только заполненные
const facts = computed(() =>
  (
    [
      { label: 'Категория', value: categories.value[0]?.title },
      { label: 'Дата публикации', value: formatDate(post.value.publishedAt) },
      // Время чтения приходит в минутах, числом
      { label: 'Время чтения', value: post.value.readingTime ? `${post.value.readingTime} мин` : '' },
      { label: 'Автор', value: author.value?.name },
      { label: 'Теги', value: tags.value.map(t => t.title).join(' · ') },
    ] as { label: string, value?: string }[]
  ).flatMap(({ label, value }) => {
    const text = (value ?? '').trim()
    return text ? [{ label, value: text }] : []
  }),
)

// Article JSON-LD
const articleJsonLd = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  'headline': post.value.title,
  'description': post.value.excerpt,
  'image': coverImage.value?.url ? imgUrl(coverImage.value.url) : undefined,
  'datePublished': post.value.publishedAt,
  'dateModified': post.value.updatedAt,
  'author': { '@type': 'Person', 'name': author.value?.name || 'idesignart' },
  'publisher': { '@type': 'Organization', 'name': 'idesignart' },
  'keywords': tags.value.map(t => t.title).join(', ') || undefined,
}))

// JSON-LD отдаём через <head> — разметка попадает и в серверный HTML.
// В шаблоне для этого использовался <Script>, но Nuxt такой компонент не
// регистрирует («Failed to resolve component: Script»), а v-html с объектом
// записывал в тег «[object Object]»
useHead(() => ({
  script: [{ key: 'article-json-ld', type: 'application/ld+json', innerHTML: jsonLd(articleJsonLd.value) }],
}))
</script>

<template>
  <article class="article-page post-page">
    <!-- Хиро: заголовок, анонс, обложка и строка полей под ней -->
    <ArticleHero
      :title="post.title"
      :subtitle="post.excerpt"
      :image="coverImage"
      :facts="facts"
    />

    <!-- Текст статьи -->
    <ArticleBody :content="post.content" />

    <!-- Подписка на новые материалы и заявка -->
    <ArticleCta heading="Понравилась статья?">
      <p class="cta-text">
        Подпишитесь на новые материалы или обсудите свой проект с нами.
      </p>
      <template #actions>
        <NuxtLink to="/contacts" class="btn-lime">
          Обсудить проект
          <UIcon name="i-lucide-arrow-right" class="h-4 w-4" aria-hidden="true" />
        </NuxtLink>
        <NuxtLink to="/blog" class="btn-outline">
          Все статьи
        </NuxtLink>
      </template>
    </ArticleCta>
  </article>
</template>

<style scoped>
/* Панель — последняя часть страницы: до подвала — тот же отступ, что между
   частями (на странице услуги и кейса его задаёт секция «Другие проекты») */
.post-page {
  padding-bottom: var(--article-block-gap, 2.5rem);
}

/* Пояснение в панели — тот же кегль, что у пояснения заявки на странице кейса */
.cta-text {
  margin: 1rem 0 0;
  font-size: 1.375rem;
  font-weight: 500;
  line-height: 1.35;
  color: var(--article-muted);
}

/* Вторая кнопка панели — пилюля с обводкой вместо заливки. Размер — как у
   кнопки заявки (.btn-lime): толщина обводки вычтена из полей */
.btn-outline {
  display: inline-flex;
  align-items: center;
  padding: calc(1rem - 1px) calc(1.75rem - 1px);
  border: 1px solid color-mix(in srgb, var(--color-ink) 40%, transparent);
  border-radius: var(--radius-pill);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  color: var(--color-ink);
  transition:
    border-color var(--duration-base) var(--ease-premium),
    transform var(--duration-fast) var(--ease-premium);
}
.btn-outline:hover {
  border-color: var(--color-ink);
}
.btn-outline:active {
  transform: translateY(1px);
}
</style>
