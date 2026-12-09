<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Category, Project } from '#shared/types/payload'
import type { SilkRibbon } from '~/components/SilkBackdrop.vue'

/**
 * PortfolioShowcase — блок «Портфолио» (редизайн v5, главный слайд).
 *
 * Полноэкранная тёмная глава. Главное визуальное событие страницы — слайд
 * с обложкой проекта почти во всю ширину (поля 4vw) и на всю высоту между
 * верхней панелью и лентой миниатюр. Заголовок лишь обозначает раздел:
 * небольшая панель сверху — название, линия и стрелки.
 *
 * Описание проекта — поверх фотографии, в левом нижнем углу, над
 * градиентным затемнением: категория, заголовок, метаданные и «Смотреть
 * проект». При смене проекта текст перезапускает каскад; смена не использует
 * Vue-Transition — ключ перезапускает CSS-анимацию.
 *
 * Фон — фирменный эспрессо с бронзовым светом и зерном; поверх медленно
 * течёт шёлк (SilkBackdrop).
 *
 * Слайдер — готовый UCarousel из UI kit (как «Как мы работаем»,
 * ProcessSteps): листается перетаскиванием — мышью на десктопе, свайпом
 * на телефоне. Перетаскивание — не единственный способ (WCAG 2.5.7):
 * стрелки, миниатюры и клавиши ← / → (фокус внутри секции) листают тот же
 * слайдер.
 *
 * Данные: проекты из Payload (ручной выбор в админке либо featured).
 */
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  projects?: (Project | number)[] | null
  /** Надзаголовок блока из CMS («Портфолио») — название главы в панели */
  eyebrow?: string
  title?: string
  limit?: number
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
const pad = (n: number) => String(n).padStart(2, '0')

/* Название главы в панели: место для названия одно, его занимает
   надзаголовок блока («Портфолио»); без него — заголовок */
const label = computed(() => props.eyebrow?.trim() || props.title?.trim() || 'Портфолио')

/* ---------- проекты: ручной выбор из CMS либо featured ---------- */
const manualProjects = computed(() =>
  (props.projects ?? []).filter((p): p is Project =>
    Boolean(p) && typeof p === 'object' && 'slug' in p,
  ),
)

const { data } = useProjects({ featured: manualProjects.value.length === 0, limit: props.limit || 6 })
/* Имя не совпадает с prop projects (ручной выбор из CMS) намеренно: это итоговый
   список для показа — ручной выбор, а без него — featured. Одноимённая
   computed-переменная перекрывала prop (vue/no-dupe-keys) */
const displayProjects = computed(() =>
  manualProjects.value.length ? manualProjects.value : (data.value?.docs || []),
)

/* ---------- карусель ---------- */
/** Доступ к API карусели. UCarousel (Nuxt UI 4.9) отдаёт наружу только
 *  emblaRef и emblaApi; типы самого embla в web-приложение не подняты,
 *  поэтому описаны только методы, которые здесь используются */
interface CarouselApi {
  scrollTo: (index: number) => void
  scrollPrev: () => void
  scrollNext: () => void
}
const carousel = ref<{ emblaApi?: CarouselApi } | null>(null)

/* Индекс текущего слайда приходит из карусели (событие select): описание,
   счётчик, линия прогресса и активные миниатюры следуют за ним при любом
   способе листания — перетаскивании, стрелках, клавишах. Выборка может
   стать короче уже выбранного слайда — тогда показываем первый проект */
const active = ref(0)

const current = computed(
  () => displayProjects.value[active.value] ?? displayProjects.value[0],
)
const total = computed(() => displayProjects.value.length)

function onSelect(index: number) {
  active.value = index
}

/* Карусель кольцевая (loop): за последним проектом идёт первый и обратно.
   Все способы листания ведут сюда — это один и тот же слайдер. Клавиши ← / →
   при этом слушает секция (capture, с остановкой распространения):
   собственный обработчик карусели не должен сработать следом — API embla
   переключает слайд мгновенно, и второй вызов сделал бы ещё один шаг */
const next = () => carousel.value?.emblaApi?.scrollNext()
const prev = () => carousel.value?.emblaApi?.scrollPrev()
const go = (i: number) => carousel.value?.emblaApi?.scrollTo(i)

/* Слайды вплотную и точно по краям рамки: UI kit кладёт на слайд ps-4 и
   компенсирует его отрицательным полем контейнера — это его зазор между
   слайдами, здесь он не нужен. Каждый слайд обрезает своё фото: наезд
   текущего слайда не заезжает на соседний. Карусель растянута на высоту
   слайда цепочкой flex: сцена получает высоту от раскладки секции, и
   процентные высоты для детей не определены */
const carouselUi = {
  root: 'flex w-full flex-col',
  /* Курсор обещает перетаскивание, при нажатии — «схватили» */
  viewport: 'flex flex-col flex-1 cursor-grab active:cursor-grabbing',
  container: 'flex-1 ms-0 items-stretch',
  item: 'relative ps-0 overflow-hidden',
}

/* Обложки остальных слайдов грузятся заранее, как только блок подходит
   к экрану. lazy здесь не годится: дальние слайды за пределами порога
   ленивой загрузки подъезжали бы пустыми, пока картинка не догрузится */
const preloadCovers = ref(false)
let coversObserver: IntersectionObserver | null = null

/* ---------- медиа ---------- */
const populatedCover = (p?: Project | null) =>
  p && p.coverImage && typeof p.coverImage === 'object' ? p.coverImage : null

const absUrl = (url?: string | null) =>
  url ? (url.startsWith('http') ? url : `${payloadBase}${url}`) : ''

const coverUrl = (p?: Project | null) => absUrl(populatedCover(p)?.url)
const coverAlt = (p?: Project | null) => populatedCover(p)?.alt || p?.title || ''

/** Плашка типа объекта: категория проекта, при отсутствии — тип из meta */
const propertyLabels: Record<string, string> = {
  apartment: 'Квартира',
  house: 'Частный дом',
  office: 'Офис',
  retail: 'Ритейл',
  hospitality: 'HoReCa',
  other: 'Другой объект',
}
const badge = computed(() => {
  const cats = (current.value?.categories ?? []).filter(
    (c): c is Category => Boolean(c) && typeof c === 'object',
  )
  if (cats[0]?.title) return cats[0].title
  const pt = current.value?.details?.propertyType
  return pt ? propertyLabels[pt] : null
})

/** Строка метаданных: площадь | локация | год */
const metaLine = computed(() => {
  const m = current.value?.details
  return [m?.area ? `${m.area} м²` : null, m?.location, m?.year ? String(m.year) : null]
    .filter(Boolean)
    .join(' | ')
})

/* ---------- шёлк: слои фона ---------- */
/* Слайд закрывает почти весь блок, поэтому ленты идут вдоль верхней панели
   и нижней строки, а их светлые края пересекают именно эти полосы — и только
   там, где нет текста: название, стрелки и счётчик стоят на тёмном.
   Толщина и свет — как в «Чем мы можем помочь» (одна широкая вуаль, средние
   ленты, тонкий блик): очертание каждой ленты читается по её тонкому краю,
   а не по широкой светлой полосе. Поле 1440×900 растягивается на слой шире
   блока на 7% с каждой стороны */
const SILK: SilkRibbon[] = [
  // Широкая волна вдоль верха — за панелью главы, слева уходит под слайд
  {
    key: 'top',
    d: 'M -240 420 C 240 330 560 200 880 60 S 1280 -140 1680 -40',
    mid: [588, 182],
    normal: [0.366, 0.93],
    band: 140,
    halo: 250,
    ends: [-240, 420, 1680, -40],
    duration: 30,
    delay: 0.5,
    drift: [[-1.8, 1.4, 1.03], [1.8, -1.4, 1]],
  },
  // Тонкая лента наискось — вторым слоем, пересекает полосу справа от центра
  {
    key: 'cross',
    d: 'M -240 520 C 240 440 520 300 840 150 S 1240 -60 1680 -40',
    mid: [789, 170],
    normal: [0.425, 0.906],
    band: 48,
    halo: 95,
    ends: [-240, 520, 1680, -40],
    duration: 24,
    delay: 0.7,
    drift: [[1.6, -1.2, 1.02], [-1.6, 1.2, 1]],
  },
  // Нижняя волна — под слайдом, гребень ниже миниатюр (вдоль низа блока);
  // начинается правее счётчика. Нормаль вверх: тонкий край ленты — с той
  // стороны, что видна из полосы под слайдом
  {
    key: 'bottom',
    d: 'M 240 757 C 440 937 700 837 980 907 S 1340 1037 1680 887',
    mid: [580, 873],
    normal: [0.05, -0.999],
    band: 115,
    halo: 190,
    ends: [240, 757, 1680, 887],
    duration: 36,
    delay: 0.9,
    drift: [[1.6, -1.4, 1.02], [-1.8, 1.4, 1.05]],
  },
  // Тонкий блик в левом поле — из нижнего угла вверх
  {
    key: 'left',
    d: 'M 60 1040 C 240 780 -40 460 -140 -80',
    mid: [65, 585],
    normal: [0.95, -0.32],
    band: 28,
    halo: 64,
    ends: [60, 1040, -140, -80],
    duration: 24,
    delay: 1.1,
    drift: [[-1.2, 1.8, 1], [1.2, -1.8, 1.04]],
  },
  // Лента в правом поле — за краем слайда; ось у самого края экрана, и в
  // поле видна её левая половина — нормаль ведёт тонкий край туда
  {
    key: 'right',
    d: 'M 1380 -120 C 1240 240 1460 560 1280 1040',
    mid: [1345, 415],
    normal: [-1, 0.08],
    band: 105,
    halo: 180,
    ends: [1380, -120, 1280, 1040],
    duration: 28,
    delay: 1.3,
    drift: [[1.4, 1.6, 1.02], [-1.4, -1.6, 1]],
  },
]

/* Секция нужна наблюдателю, который заранее грузит обложки (preloadCovers) */
const sectionEl = ref<HTMLElement | null>(null)

/* Reduced motion: смена слайдов — без анимации. Узнаём на клиенте: до
   монтирования значение одинаковое на сервере и на клиенте, разметка
   первого рендера совпадает */
const reducedMotion = ref(false)

/* Лента миниатюр на телефоне прокручивается: активная миниатюра держится
   в поле зрения. Лист прокручиваем сами — scrollIntoView повёл бы за
   собой и страницу по вертикали */
const thumbsEl = ref<HTMLElement | null>(null)

watch(active, (i) => {
  const strip = thumbsEl.value
  const thumb = strip?.children[i] as HTMLElement | undefined
  if (!strip || !thumb) return
  const target = thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2
  strip.scrollTo({
    left: Math.max(0, target),
    behavior: reducedMotion.value ? 'auto' : 'smooth',
  })
})

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Обложки остальных слайдов — с запасом до входа блока (см. preloadCovers)
  if (sectionEl.value) {
    coversObserver = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      preloadCovers.value = true
      coversObserver?.disconnect()
    }, { rootMargin: '400px' })
    coversObserver.observe(sectionEl.value)
  }
})

onBeforeUnmount(() => {
  coversObserver?.disconnect()
})
</script>

<template>
  <section
    ref="sectionEl"
    class="showcase"
    :aria-label="label"
    @keydown.left.capture.prevent.stop="prev"
    @keydown.right.capture.prevent.stop="next"
  >
    <!-- Шёлк: над фоном, под слайдом -->
    <SilkBackdrop class="show-silk" :layers="SILK" />

    <!-- Панель главы: название, линия и стрелки переключения -->
    <header class="show-bar" data-reveal="fade">
      <h2 class="show-title">{{ label }}</h2>
      <span class="show-line" aria-hidden="true" />
      <div
        v-if="total > 1"
        class="nav"
        role="group"
        aria-label="Переключение проектов"
      >
        <button
          type="button"
          class="nav-btn"
          aria-label="Предыдущий проект"
          @click="prev"
        >
          <UIcon name="i-lucide-chevron-left" class="h-5 w-5" />
        </button>
        <button
          type="button"
          class="nav-btn"
          aria-label="Следующий проект"
          @click="next"
        >
          <UIcon name="i-lucide-chevron-right" class="h-5 w-5" />
        </button>
      </div>
    </header>

    <!-- Слайд: обложки едут перетаскиванием, описание стоит поверх -->
    <div v-if="total && current" class="stage" data-reveal="zoom">
      <div class="frame">
        <UCarousel
          ref="carousel"
          v-slot="{ item, index }"
          :items="displayProjects"
          align="start"
          :loop="total > 1"
          :duration="reducedMotion ? 0 : undefined"
          aria-label="Проекты"
          :ui="carouselUi"
          @select="onSelect"
        >
          <!-- sizes — синтаксис NuxtImg: «брейкпоинт:ширина» с брейкпоинтами
               из nuxt.config, ключ — верхняя граница экрана (до md слайд
               чуть шире в процентах: меньше поля). CSS-запросы NuxtImg не
               разбирает и запрашивает картинку в пару пикселей -->
          <NuxtImg
            v-if="coverUrl(item)"
            :src="coverUrl(item)"
            :alt="coverAlt(item)"
            sizes="xs:94vw md:92vw 2xl:92vw"
            format="webp,avif"
            :loading="index === 0 || preloadCovers ? 'eager' : 'lazy'"
            :fetchpriority="index === 0 ? undefined : 'low'"
            decoding="async"
            class="work-img"
            :class="{ 'is-live': index === active }"
          />
        </UCarousel>

        <!-- Описание проекта: keyed-ключ перезапускает каскад появления -->
        <div :key="current.id" class="panel">
          <div class="panel-main" aria-live="polite">
            <p v-if="badge" class="panel-badge panel-item" style="--pi: 0">{{ badge }}</p>
            <h3 class="panel-title panel-item" style="--pi: 1">{{ current.title }}</h3>
            <p v-if="metaLine" class="panel-meta panel-item" style="--pi: 2">{{ metaLine }}</p>

            <NuxtLink
              :to="`/portfolio/${current.slug}`"
              class="panel-link panel-item"
              style="--pi: 3"
              :aria-label="`Открыть проект ${current.title}`"
            >
              <span class="panel-link-label">Смотреть проект</span>
              <span class="panel-link-orb" aria-hidden="true">
                <UIcon name="i-lucide-arrow-right" class="h-4.5 w-4.5" />
              </span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Пустая выборка -->
    <div v-else class="stage-empty" data-reveal>
      <p>Проекты скоро появятся в этом разделе.</p>
    </div>

    <!-- Нижняя строка: счётчик, линия прогресса, лента миниатюр -->
    <div
      v-if="total > 1"
      class="show-foot"
      data-reveal="fade"
      style="--reveal-delay: 150ms"
    >
      <p class="count" aria-hidden="true">
        {{ pad(active + 1) }} <span>/</span> {{ pad(total) }}
      </p>
      <span class="progress" aria-hidden="true">
        <span
          class="progress-fill"
          :style="{ transform: `scaleX(${(active + 1) / total})` }"
        />
      </span>

      <div
        ref="thumbsEl"
        class="thumbs"
        role="group"
        aria-label="Миниатюры проектов"
      >
        <button
          v-for="(p, i) in displayProjects"
          :key="p.id"
          type="button"
          class="thumb"
          :class="{ 'is-active': i === active }"
          :aria-label="`Показать проект ${p.title}`"
          :aria-current="i === active"
          @click="go(i)"
        >
          <NuxtImg
            v-if="coverUrl(p)"
            :src="coverUrl(p)"
            :alt="''"
            sizes="120px"
            format="webp"
            loading="lazy"
            decoding="async"
          />
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
 * Секция: весь вьюпорт, тёмный эспрессо с бронзовым светом.
 * Сверху вниз: панель главы, слайд (всё место между панелью и
 * лентой), лента миниатюр.
 * ========================================================= */
.showcase {
  /* Поля слайда — почти вся ширина (на референсе 3–5vw) */
  --pad-x: clamp(0.75rem, 4vw, 5rem);
  --cream: #f6f1e7;
  --champagne: #e9cfa6;

  position: relative;
  display: flex;
  flex-direction: column;
  /* Весь вьюпорт — как соседние главы. Поля сверху и снизу — 3vh, как у
     «Как мы работаем»: шапка сайта не липкая, и когда блок верхом стоит у
     края экрана (хеш-навигация, прокрутка на экран), панель главы и лента
     миниатюр не липнут к краям. Слайд забирает остаток высоты.
     Фолбэки: vh → svh → dvh */
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  padding-top: clamp(1.25rem, 3vh, 2.5rem);
  padding-bottom: clamp(1.25rem, 3vh, 2.5rem);
  /* Выше контейнера (1920) слайд дальше не растёт: поля добирают ширину
     до него */
  padding-inline: max(var(--pad-x), calc((100% - var(--container-max)) / 2 + 4rem));
  overflow: hidden;
  /* Бронзовый свет из правого верхнего угла — как на референсе */
  background:
    radial-gradient(
      70% 62% at 100% 0%,
      rgba(196, 150, 102, 0.3) 0%,
      rgba(196, 150, 102, 0) 70%
    ),
    radial-gradient(
      64% 70% at 0% 100%,
      rgba(196, 150, 102, 0.14) 0%,
      rgba(196, 150, 102, 0) 70%
    ),
    linear-gradient(180deg, #31261c 0%, var(--color-espresso) 56%, #1c1510 100%);
  color: var(--cream);
  font-family: var(--font-display);
}

/* Зерно — фирменная «плёночная» текстура поверх всего блока */
.showcase::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 50;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E");
  opacity: 0.05;
  pointer-events: none;
}

/* Шёлк: рисунок и движение — в SilkBackdrop, здесь только место в порядке
   наложения — над фоном, под слайдом */
.show-silk {
  z-index: 1;
}

/* ---------- панель главы ---------- */
.show-bar {
  position: relative;
  z-index: 40;
  flex: none;
  display: flex;
  align-items: center;
  gap: clamp(0.875rem, 1.6vw, 1.75rem);
  margin-bottom: clamp(0.625rem, 1.4vh, 1.125rem);
}

/* Название лишь обозначает раздел — некрупное, в одну строку */
.show-title {
  margin: 0;
  font-size: clamp(1.25rem, 1.7vw, 1.75rem);
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1;
  white-space: nowrap;
  color: #fdfaf3;
}

/* Десктоп: название набрано как «Как мы работаем» (общий .sec-title
   в main.css) — тот же кегль, толщина, трекинг и интерлиньяж. Панель главы
   становится выше — слайд под ней забирает остаток экрана */
@media (min-width: 1024px) {
  .show-title {
    font-size: clamp(2.5rem, 5.5vw, 7rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.04;
  }
}

/* Линия от названия до стрелок */
.show-line {
  flex: 1 1 auto;
  height: 1px;
  background: rgba(246, 241, 231, 0.22);
}

.nav {
  flex: none;
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: clamp(2.5rem, 3vw, 2.875rem);
  height: clamp(2.5rem, 3vw, 2.875rem);
  border: 1px solid rgba(246, 241, 231, 0.36);
  border-radius: 50%;
  background: transparent;
  color: var(--cream);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-premium),
    border-color var(--duration-fast) var(--ease-premium),
    color var(--duration-fast) var(--ease-premium);
}
.nav-btn:hover {
  background-color: var(--cream);
  border-color: var(--cream);
  color: var(--color-espresso);
}
.nav-btn:focus-visible {
  outline: 2px solid var(--cream);
  outline-offset: 3px;
}

/* ---------- слайд ---------- */
/* Занимает всё место между панелью и лентой. На невысоком экране не
   сплющивается ниже 54vh — тогда секция становится выше вьюпорта (порог
   подобран под окно 600px: слайд не упирается в него и блок помещается) */
.stage {
  position: relative;
  z-index: 10;
  flex: 1 1 auto;
  min-height: clamp(16rem, 54vh, 46rem);
  display: flex;
}

.frame {
  position: relative;
  /* Карусель внутри — flex-пункт: тянется на высоту рамки (см. carouselUi) */
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  border-radius: clamp(16px, 1.6vw, 28px);
  overflow: hidden;
  isolation: isolate;
  background-color: var(--color-surface-alt);
  box-shadow: 0 32px 110px rgba(0, 0, 0, 0.42);
}

.work-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Ставший текущим слайд медленно оседает с лёгкого наезда */
.work-img.is-live {
  animation: work-zoom 2.6s var(--ease-out) both;
}
@keyframes work-zoom {
  from {
    transform: scale(1.07);
  }
  to {
    transform: none;
  }
}

/* Затемнение под описание: снизу вверх и от левого края */
.frame::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 20;
  background:
    linear-gradient(
      to top,
      rgba(22, 16, 11, 0.82) 0%,
      rgba(22, 16, 11, 0.46) 20%,
      rgba(22, 16, 11, 0) 56%
    ),
    linear-gradient(80deg, rgba(22, 16, 11, 0.62) 0%, rgba(22, 16, 11, 0) 56%);
  pointer-events: none;
}

/* Фокус клавиатурой на самой карусели (область перетаскивания — tabindex=0):
   кольцо внутри рамки */
.frame :deep([data-slot='root']):focus-visible {
  outline: 2px solid rgba(246, 241, 231, 0.9);
  outline-offset: -6px;
}

/* ---------- описание проекта поверх слайда ---------- */
.panel {
  position: absolute;
  inset: auto 0 0 0;
  z-index: 30;
  padding: clamp(1.25rem, 3vw, 3rem);
  /* Текст не мешает перетаскиванию — кликабельна только ссылка */
  pointer-events: none;
}
.panel :deep(a) {
  pointer-events: auto;
}

.panel-main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(0.4rem, 1.1vh, 0.75rem);
}

.panel-badge {
  margin: 0;
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: rgba(246, 241, 231, 0.8);
}

.panel-title {
  margin: 0;
  max-width: 18ch;
  font-size: clamp(1.75rem, 3.4vw, 3.75rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1.06;
  color: #fdfaf3;
  text-wrap: balance;
  text-shadow: 0 2px 28px rgba(0, 0, 0, 0.4);
}

.panel-meta {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(246, 241, 231, 0.74);
}

/* «Смотреть проект» — пилюля с обводкой: подпись и круг-стрелка */
.panel-link {
  display: inline-flex;
  align-items: center;
  gap: 0.875rem;
  margin-top: clamp(0.6rem, 1.8vh, 1.25rem);
  padding: 0.3rem 0.3rem 0.3rem 1.375rem;
  border: 1px solid rgba(246, 241, 231, 0.5);
  border-radius: var(--radius-pill);
  background-color: rgba(24, 17, 12, 0.22);
  color: var(--cream);
  text-decoration: none;
  transition:
    background-color var(--duration-base) var(--ease-premium),
    border-color var(--duration-base) var(--ease-premium);
}

.panel-link-orb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  background-color: rgba(246, 241, 231, 0.16);
  transition:
    background-color var(--duration-base) var(--ease-premium),
    color var(--duration-base) var(--ease-premium),
    transform var(--duration-base) var(--ease-premium);
}

.panel-link-label {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.panel-link:hover,
.panel-link:focus-visible {
  border-color: var(--cream);
  background-color: rgba(246, 241, 231, 0.1);
}
.panel-link:hover .panel-link-orb,
.panel-link:focus-visible .panel-link-orb {
  background-color: var(--cream);
  color: var(--color-espresso);
  transform: translateX(3px);
}
/* Кольцо фокуса — светлое: глобальное эспрессо на фото не видно */
.panel-link:focus-visible {
  outline: 2px solid var(--cream);
  outline-offset: 3px;
}

/* Каскад появления описания: панель монтируется заново при каждой смене
   (:key), анимация детей стартует автоматически */
.panel-item {
  animation: panel-up 0.65s var(--ease-premium) both;
  animation-delay: calc(120ms + var(--pi) * 80ms);
}
@keyframes panel-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ---------- нижняя строка: счётчик, прогресс, миниатюры ---------- */
.show-foot {
  position: relative;
  z-index: 40;
  flex: none;
  display: flex;
  align-items: center;
  gap: clamp(1rem, 2vw, 2rem);
  min-height: clamp(2.5rem, 6vh, 3.75rem);
  margin-top: clamp(0.625rem, 1.6vh, 1.125rem);
}

.count {
  flex: none;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  letter-spacing: 0.18em;
  color: rgba(246, 241, 231, 0.72);
}
.count span {
  opacity: 0.45;
}

/* Прогресс — hairline от счётчика до миниатюр; заполнена пройденная часть */
.progress {
  position: relative;
  flex: 1 1 auto;
  height: 1px;
  background: rgba(246, 241, 231, 0.18);
}
.progress-fill {
  position: absolute;
  inset: 0;
  background: var(--champagne);
  transform-origin: left center;
  transition: transform 0.6s var(--ease-premium);
}

/* Лента миниатюр: на десктопе помещается целиком, на телефоне
   прокручивается пальцем */
.thumbs {
  position: relative; /* offsetLeft миниатюр считается от ленты */
  flex: none;
  display: flex;
  gap: 0.5rem;
  max-width: 62%;
  overflow-x: auto;
  scrollbar-width: none;
}
.thumbs::-webkit-scrollbar {
  display: none;
}

.thumb {
  position: relative;
  flex: none;
  /* Высота — от высоты экрана, но не больше 4.2vw ширины экрана: на
     планшете все шесть миниатюр помещаются в строку без прокрутки */
  height: clamp(2.25rem, min(6vh, 4.2vw), 3.75rem);
  aspect-ratio: 8 / 5;
  padding: 0;
  border: 1px solid rgba(246, 241, 231, 0.22);
  border-radius: 10px;
  overflow: hidden;
  background: none;
  cursor: pointer;
  opacity: 0.55;
  transition:
    opacity var(--duration-fast) var(--ease-premium),
    border-color var(--duration-fast) var(--ease-premium);
}
.thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.thumb:hover {
  opacity: 0.85;
}
.thumb.is-active {
  opacity: 1;
  border-color: var(--cream);
}
.thumb:focus-visible {
  outline: 2px solid rgba(246, 241, 231, 0.9);
  outline-offset: 2px;
}

/* ---------- пустая выборка ---------- */
.stage-empty {
  position: relative;
  z-index: 10;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: rgba(246, 241, 231, 0.7);
}

/* ---------- адаптив ---------- */
@media (max-width: 767px) {
  /* Отступы по краям минимальные: слайд занимает всю контентную зону
     (блок на телефоне прокручивается — поле снизу как у прокручиваемых
     секций) */
  .showcase {
    --pad-x: 12px;
    padding-top: 0.5rem;
    padding-bottom: clamp(0.75rem, 1.6vh, 1.25rem);
  }

  /* Панель компактнее */
  .show-bar {
    gap: 0.75rem;
    margin-bottom: 0.625rem;
  }
  .show-title {
    font-size: 1.125rem;
  }
  .nav {
    gap: 0.5rem;
  }
  .nav-btn {
    width: 2.25rem;
    height: 2.25rem;
  }

  /* Слайд вертикальный: фото во всю ширину, описание снизу. Нижний порог —
     фиксированный, а не доля экрана: иначе на невысоком телефоне он выше
     места, которое остаётся слайду, и блок выходит за экран */
  .stage {
    min-height: 18rem;
  }
  .frame {
    border-radius: 18px;
  }
  .panel {
    padding: 1.25rem;
  }
  .panel-title {
    font-size: clamp(1.5rem, 7.4vw, 2.125rem);
  }
  .panel-link {
    gap: 0.75rem;
    padding-left: 1.125rem;
  }
  .panel-link-orb {
    width: 2rem;
    height: 2rem;
  }

  /* Лента миниатюр — во всю оставшуюся ширину, прокручивается */
  .show-foot {
    gap: 0.75rem;
    min-height: 2.5rem;
    margin-top: 0.625rem;
  }
  .progress {
    display: none;
  }
  .thumbs {
    flex: 1 1 auto;
    max-width: none;
  }
  .thumb {
    height: 2.25rem;
    border-radius: 8px;
  }
}

/* Узкие телефоны: без счётчика — миниатюрам нужно место */
@media (max-width: 389px) {
  .count {
    display: none;
  }
}
</style>
