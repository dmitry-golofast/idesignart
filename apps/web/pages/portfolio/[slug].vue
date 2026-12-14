<script setup lang="ts">
import { computed } from 'vue'
import type { Project } from '#shared/types/payload'

/**
 * /portfolio/[slug] — страница кейса.
 * Главный SEO-актив для long-tail трафика.
 * Структура по REFERENCES_AND_STRATEGY.md п. 3.4.
 *
 * Макет — как у посадочной услуги (/services/[slug]): хиро с фото и строкой
 * полей под ним → описание из шести блоков в две колонки → галерея с
 * заголовком → заявка «Хотите так же?» → «Другие проекты». Секции и общие
 * мерки страницы (.article-page) — общие, components/article; различия —
 * в полях: строка под фото собирается ещё и из параметров проекта, вместо
 * стоимости — приглашение, вместо выбранных вручную проектов — остальные
 * кейсы сайта.
 */
const route = useRoute()
const slug = route.params.slug as string

// Запрос уходит первым и ждёт вместе с запросом кейса, а не после него
const { data: otherData } = useProjects({ limit: 12 })

const { data, error } = await useProject(slug)

if (error.value || !data.value?.docs?.length) {
  throw createError({ statusCode: 404, statusMessage: 'Проект не найден', fatal: true })
}

// После throw выше — docs гарантированно есть.
const project = computed<Project>(() => data.value!.docs[0]!)

// coverImage — связь Payload (number | Media) → объект
const coverImage = computed(() => populated(project.value.coverImage))

useSeo({
  title: project.value.meta?.title || `${project.value.title} — дизайн-проект`,
  description: project.value.meta?.description || project.value.excerpt,
  image: coverImage.value?.url,
  noindex: project.value.meta?.noindex ?? false,
  type: 'article',
})

/* ---------- строка полей под фото в хиро ---------- */
// Значение из группы «Поля под фото» главнее; пустое поле берётся из
// «Параметров проекта». Всего в строке не больше шести полей: когда клиент и
// услуга не заполнены, свободные места занимают стиль и срок
const propertyLabels: Record<string, string> = {
  apartment: 'Квартира',
  house: 'Дом',
  office: 'Офис',
  hospitality: 'HoReCa',
  retail: 'Retail',
  other: 'Другое',
}
const styleLabels: Record<string, string> = {
  modern: 'Современный',
  minimal: 'Минимализм',
  scandi: 'Скандинавский',
  loft: 'Лофт',
  classic: 'Классика',
  neoclassic: 'Неоклассика',
  japandi: 'Джапанди',
}
const budgetLabels: Record<string, string> = {
  'under-500k': 'до 500 тыс ₽',
  '500k-1m': '500 тыс – 1 млн ₽',
  '1m-3m': '1–3 млн ₽',
  'over-3m': '3+ млн ₽',
}

const facts = computed(() => {
  const f = project.value.heroFacts
  const d = project.value.details
  // Диапазон «Не указан» — то же, что пустой
  const budget = d?.budgetRange && d.budgetRange !== 'private' ? budgetLabels[d.budgetRange] : ''
  const propertyType = d?.propertyType ? propertyLabels[d.propertyType] || d.propertyType : ''
  const all = [
    { label: 'Клиент', value: f?.client },
    { label: 'Локация', value: f?.location || d?.location },
    { label: 'Услуга', value: f?.service },
    {
      label: 'Тип проекта',
      value: f?.projectType || [propertyType, d?.area ? `${d.area} м²` : ''].filter(Boolean).join(' · '),
    },
    // Год приходит числом — строкой делаем сами
    { label: 'Год реализации', value: f?.year || d?.year?.toString() },
    { label: 'Бюджет', value: f?.budget || budget },
    { label: 'Стиль', value: d?.style ? styleLabels[d.style] || d.style : '' },
    { label: 'Срок', value: d?.duration },
  ]
  return all
    .flatMap(({ label, value }) => {
      const text = (value ?? '').trim()
      return text ? [{ label, value: text }] : []
    })
    .slice(0, 6)
})

/* ---------- описание проекта ---------- */
// Шесть блоков группы «Описание проекта»; показываются только заполненные
const storyBlocks = useStoryBlocks(() => project.value.story)

/* ---------- другие проекты ---------- */
// Остальные кейсы с обложкой: сначала из тех же категорий, дальше — в порядке
// сайта (избранные, затем свежие). Четыре карточки — два ряда
const categoryIdsOf = (p: Project) =>
  (p.categories ?? []).flatMap((c) => {
    const id = populated(c)?.id ?? (typeof c === 'number' ? c : null)
    return id === null ? [] : [id]
  })

const otherProjects = computed<Project[]>(() => {
  const current = project.value
  const categories = new Set(categoryIdsOf(current))
  const sameCategory = (p: Project) =>
    categoryIdsOf(p).some(id => categories.has(id)) ? 1 : 0
  return (otherData.value?.docs ?? [])
    .filter(p => p.id !== current.id && populated(p.coverImage)?.url)
    .toSorted((a, b) => sameCategory(b) - sameCategory(a))
    .slice(0, 4)
})
</script>

<template>
  <article class="article-page">
    <!-- Хиро: заголовок, подзаголовок, обложка и строка полей под ней -->
    <ArticleHero
      :title="project.title"
      :subtitle="project.excerpt"
      :image="coverImage"
      :facts="facts"
    />

    <!-- Описание проекта: шесть блоков в две колонки -->
    <ArticleStory
      :blocks="storyBlocks"
      label="О проекте"
    />

    <!-- Галерея с заголовком -->
    <ArticleGallery
      :title="project.galleryTitle || 'Галерея проекта'"
      :items="project.gallery"
      :alt="project.title"
    />

    <!-- Заявка: вместо стоимости на странице услуги -->
    <ArticleCta heading="Хотите так же?">
      <p class="cta-text">
        Расскажите о своём объекте: предложим решения и рассчитаем стоимость.
      </p>
    </ArticleCta>

    <!-- Другие проекты -->
    <ArticleMoreProjects
      v-if="otherProjects.length"
      :projects="otherProjects"
    />
  </article>
</template>

<style scoped>
/* Пояснение в панели заявки — тот же кегль, что у запасной строки стоимости
   на странице услуги */
.cta-text {
  margin: 1rem 0 0;
  font-size: 1.375rem;
  font-weight: 500;
  line-height: 1.35;
  color: var(--article-muted);
}
</style>
