<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { CSSProperties } from 'vue'
import type { Media } from '#shared/types/payload'

/**
 * AboutRibbon — «О нас»: глава с анимированной лентой фотографий
 * (референс — раздел About на primedecor.framer.website).
 *
 * Сверху вниз: шапка главы (заголовок, hairline и кнопка «Больше о студии»),
 * крупный текст и лента фотографий во всю ширину экрана — кадры уходят за
 * оба края. На десктопе всё вместе занимает ровно один экран (как соседние
 * главы): ленте достаётся вся высота под текстом.
 *
 * Лента бесконечная: дорожка из двух одинаковых наборов кадров едет влево и
 * сдвигается ровно на ширину набора, поэтому стык незаметен. Движение —
 * CSS-animation (compositor), с постоянной скоростью: длительность
 * считается от измеренной ширины набора. Вне экрана лента стоит.
 *
 * Ленту можно остановить (WCAG 2.2.2) — круглая кнопка в шапке. В
 * остановленной ленте кадры листаются прокруткой: сдвиг анимации
 * переносится в scrollLeft без скачка, а при повторном запуске анимация
 * продолжает с того же места (отрицательная задержка). Тот же прокручиваемый
 * вид — без JS и при prefers-reduced-motion: там лента не едет никогда.
 *
 * Кадры — ручной выбор из CMS (items) либо обложки избранных проектов.
 * Без единого кадра ленты нет — глава остаётся заголовком с текстом.
 */

interface RibbonItemData {
  image?: number | Media | null
  alt?: string | null
  id?: string | null
}

interface CtaData {
  enabled?: boolean | null
  label?: string | null
  href?: string | null
  newTab?: boolean | null
  icon?: 'arrow-up-right' | 'arrow-right' | 'none' | string | null
  variant?: 'accent' | 'dark' | 'outline' | string | null
}

/** Кадр ленты: адрес и alt (пустой alt — у повторов кадра, чтобы скринридер не читал его дважды) */
interface Card {
  src: string
  alt: string
}

const props = defineProps<{
  title?: string | null
  description?: string | null
  cta?: CtaData | null
  items?: RibbonItemData[] | null
  limit?: number | null
  // Игнорируем технические props от PageSections
  id?: string
  blockType?: string
}>()

// inheritAttrs: false — PageSections передаёт блок целиком; поля CMS,
// не объявленные пропсами, не должны попадать атрибутами в DOM
defineOptions({ inheritAttrs: false })

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string

/* ---------- безопасное чтение полей CMS ---------- */
const str = (v: unknown, d: string) => (typeof v === 'string' && v.length > 0 ? v : d)

const DEFAULT_TITLE = 'О нас'
const DEFAULT_DESCRIPTION
  = 'Сначала слушаем — потом рисуем. Изучаем сценарии дня, соединяем эстетику с функциональностью и доводим каждый интерьер до последнего выключателя.'

const titleText = computed(() => str(props.title, DEFAULT_TITLE))
const descriptionText = computed(() => str(props.description, DEFAULT_DESCRIPTION))
const headingId = useId()

/* ---------- кнопка ---------- */
const cta = computed(() => {
  const c = props.cta ?? {}
  return {
    enabled: c.enabled !== false,
    label: str(c.label, 'Больше о студии'),
    href: typeof c.href === 'string' ? c.href : '/about',
    newTab: c.newTab === true,
    icon: str(c.icon, 'arrow-up-right'),
    // Контурная пилюля — единственный вариант, который меняет вид: на светлой
    // главе «тёмная» (светлая пилюля для фото) неотличима от акцентной
    outline: c.variant === 'outline',
  }
})
const ctaVisible = computed(() => cta.value.enabled && Boolean(cta.value.href))
const ctaAttrs = computed(() =>
  cta.value.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {},
)

/* ---------- кадры: ручной выбор из CMS либо обложки избранных проектов ---------- */
const absUrl = (url?: string | null) =>
  url ? (url.startsWith('http') ? url : `${payloadBase}${url}`) : ''

const manualCards = computed<Card[]>(() =>
  (props.items ?? [])
    .map(item => ({ media: populated(item.image ?? null), alt: item.alt ?? null }))
    .filter(item => Boolean(item.media?.url))
    .map(item => ({ src: absUrl(item.media?.url), alt: str(item.alt, item.media?.alt ?? '') })),
)

const { data } = useProjects({ featured: manualCards.value.length === 0, limit: props.limit || 8 })

const cards = computed<Card[]>(() => {
  if (manualCards.value.length) return manualCards.value
  return (data.value?.docs ?? [])
    .map(p => ({ cover: populated(p.coverImage), title: p.title }))
    .filter(p => Boolean(p.cover?.url))
    .map(p => ({ src: absUrl(p.cover?.url), alt: p.cover?.alt || p.title }))
})

/* ---------- набор кадров ---------- */
/* Скорость ленты, px/с: на телефоне кадры мельче — и лента медленнее */
const SPEED_DESKTOP = 44
const SPEED_MOBILE = 28
/* В наборе не меньше стольких кадров: набор шире экрана на любом мониторе,
   и за вторым набором не показывается пустота (потолок высоты ленты
   ограничивает кадр ~610px, 12 кадров — ~7300px) */
const MIN_CARDS = 12

/* Один набор: кадры, повторённые до MIN_CARDS. Alt — только у первого
   повтора: остальные повторы и вторая копия набора — декоративные */
const setCards = computed(() => {
  const list = cards.value
  const repeats = list.length ? Math.max(1, Math.ceil(MIN_CARDS / list.length)) : 0
  const set: (Card & { key: string })[] = []
  for (let r = 0; r < repeats; r++) {
    list.forEach((card, i) =>
      set.push({ ...card, alt: r === 0 ? card.alt : '', key: `${r}-${i}` }),
    )
  }
  return set
})

/* ---------- движение ленты ---------- */
/** 'scroll' — лента стоит и листается прокруткой (без JS, reduced motion,
 *  после кнопки «Остановить»); 'motion' — едет. До монтирования — 'scroll':
 *  так серверный рендер совпадает с первым клиентским */
const mode = ref<'scroll' | 'motion'>('scroll')
const playing = computed(() => mode.value === 'motion')
/** Лента может ехать (не reduced motion) — становится известно на клиенте */
const canPlay = ref(false)
const inView = ref(false)
const trackStyle = ref<CSSProperties>({})

let speed = SPEED_DESKTOP

const sectionEl = ref<HTMLElement | null>(null)
const viewportEl = ref<HTMLElement | null>(null)
const trackEl = ref<HTMLElement | null>(null)

/* Длительность одного круга — от фактической ширины набора: скорость ленты
   не зависит от числа и размера кадров */
function measure() {
  const track = trackEl.value
  const set = track?.firstElementChild
  if (!track || !set) return
  const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0
  const loop = set.getBoundingClientRect().width + gap
  if (!loop) return
  trackStyle.value = {
    ...trackStyle.value,
    '--ribbon-duration': `${loop / speed}s`,
  } as CSSProperties
}

/* Остановить: сдвиг анимации переносится в scrollLeft. Обе смены — в одной
   задаче, до следующего кадра: кадры остаются на месте */
function stop() {
  const track = trackEl.value
  const view = viewportEl.value
  if (track && view) {
    const transform = getComputedStyle(track).transform
    const shift = transform && transform !== 'none' ? Math.abs(new DOMMatrixReadOnly(transform).m41) : 0
    view.scrollLeft = shift
  }
  mode.value = 'scroll'
}

/* Запустить: анимация продолжает с места, до которого долистали, —
   отрицательная задержка равна времени, за которое лента прошла этот путь */
function start() {
  const view = viewportEl.value
  const offset = view?.scrollLeft ?? 0
  trackStyle.value = {
    ...trackStyle.value,
    animationDelay: `${-offset / speed}s`,
  } as CSSProperties
  if (view) view.scrollLeft = 0
  mode.value = 'motion'
}

function toggle() {
  if (!canPlay.value) return
  if (playing.value) stop()
  else start()
}

/* Кадры или окно изменились — ширина набора другая: длительность
   пересчитывается, место в ленте сохраняется */
function remeasure() {
  const wasPlaying = playing.value
  if (wasPlaying) stop()
  speed = window.innerWidth < 1024 ? SPEED_MOBILE : SPEED_DESKTOP
  measure()
  if (wasPlaying) start()
}

let resizeFrame = 0
function onResize() {
  if (resizeFrame) return
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0
    remeasure()
  })
}

/* ---------- загрузка кадров ---------- */
/* Дальние кадры грузятся заранее, как только блок подходит к экрану (lazy
   здесь не годится — см. «Наши работы», BlocksPortfolioShowcase) */
const preload = ref(false)
let preloadObserver: IntersectionObserver | null = null
let viewObserver: IntersectionObserver | null = null

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  speed = window.innerWidth < 1024 ? SPEED_MOBILE : SPEED_DESKTOP
  canPlay.value = !reduced && setCards.value.length > 0

  remeasure()
  if (canPlay.value) mode.value = 'motion'

  if (!('IntersectionObserver' in window)) return

  // Лента едет, только пока блок в экране
  viewObserver = new IntersectionObserver(
    ([entry]) => {
      if (entry) inView.value = entry.isIntersecting
    },
    { rootMargin: '-1px 0px -1px 0px' },
  )
  if (sectionEl.value) viewObserver.observe(sectionEl.value)

  if (sectionEl.value) {
    preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        preload.value = true
        preloadObserver?.disconnect()
      },
      { rootMargin: '400px' },
    )
    preloadObserver.observe(sectionEl.value)
  }

  window.addEventListener('resize', onResize)
})

/* Кадры пришли после монтирования (авто-режим) — дорожка в раскладке другая */
watch(cards, remeasure, { flush: 'post' })

onBeforeUnmount(() => {
  viewObserver?.disconnect()
  preloadObserver?.disconnect()
  window.removeEventListener('resize', onResize)
  if (resizeFrame) cancelAnimationFrame(resizeFrame)
})
</script>

<template>
  <section
    ref="sectionEl"
    class="about"
    :class="{ 'about--has-ribbon': setCards.length > 0 }"
    :aria-labelledby="headingId"
  >
    <!-- Шапка главы и текст: одна сетка. На десктопе кнопка — в строке
         заголовка, справа от линии (как на референсе); на телефоне — под
         текстом -->
    <div class="container-app about-top">
      <h2
        :id="headingId"
        class="sec-title about-title"
        data-reveal
      >
        {{ titleText }}
      </h2>

      <!-- Hairline от заголовка до кнопок: отрисовывается слева направо -->
      <span
        class="about-line origin-left animate-line-draw"
        aria-hidden="true"
        data-reveal="fade"
        style="--reveal-delay: 160ms"
      />

      <p
        class="about-lead"
        data-reveal
        style="--reveal-delay: 120ms"
      >
        {{ descriptionText }}
      </p>

      <!-- Остановить / запустить ленту: курсорным и клавиатурным фокусом -->
      <button
        type="button"
        class="about-toggle"
        :disabled="!canPlay"
        :aria-label="playing ? 'Остановить ленту' : 'Запустить ленту'"
        @click="toggle"
      >
        <UIcon
          :name="playing ? 'i-lucide-pause' : 'i-lucide-play'"
          class="h-4 w-4"
        />
      </button>

      <NuxtLink
        v-if="ctaVisible"
        :to="cta.href"
        class="btn-pill about-cta"
        :class="{ 'about-cta--outline': cta.outline }"
        v-bind="ctaAttrs"
        data-reveal="fade"
        style="--reveal-delay: 240ms"
      >
        {{ cta.label }}
        <span
          v-if="cta.icon !== 'none'"
          class="btn-pill-orb"
          aria-hidden="true"
        >
          <UIcon
            :name="cta.icon === 'arrow-right' ? 'i-lucide-arrow-right' : 'i-lucide-arrow-up-right'"
            class="h-3.5 w-3.5"
          />
        </span>
      </NuxtLink>
    </div>

    <!-- Лента: окно во всю ширину экрана, внутри — дорожка из двух наборов -->
    <div
      v-if="setCards.length"
      class="about-stage"
      data-reveal="fade"
      style="--reveal-delay: 200ms"
    >
      <div
        ref="viewportEl"
        class="ribbon"
        :class="{ 'is-motion': playing, 'is-offscreen': !inView }"
      >
        <div
          ref="trackEl"
          class="ribbon-track"
          :style="trackStyle"
        >
          <!-- Вторая копия набора — только для бесшовного круга -->
          <div
            v-for="copy in 2"
            :key="copy"
            class="ribbon-set"
            :aria-hidden="copy === 2 ? 'true' : undefined"
          >
            <div
              v-for="card in setCards"
              :key="card.key"
              class="ribbon-card"
            >
              <!-- sizes — ширина кадра по диапазонам экрана, синтаксис NuxtImg
                   («брейкпоинт:ширина»: значение действует от этого экрана
                   до следующего named-брейкпоинта). Кадр — 4:5 от высоты
                   ленты, а высота — доля вьюпорта -->
              <NuxtImg
                :src="card.src"
                :alt="card.alt"
                sizes="xs:78vw md:52vw 1023:40vw xl:34vw 2xl:31vw 3xl:23vw"
                format="webp,avif"
                :loading="preload ? 'eager' : 'lazy'"
                fetchpriority="low"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
 * Глава: весь вьюпорт, светлая (крем). Сверху вниз: шапка с
 * текстом, лента — вся высота под ними.
 * ========================================================= */
.about {
  position: relative;
  display: flex;
  flex-direction: column;
  /* До десктопа (планшет и телефон) лента — фиксированной высоты, а не весь
     остаток экрана: кадры не растягиваются на полэкрана, а группа «шапка,
     текст, лента» стоит по центру главы */
  justify-content: center;
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  padding-top: clamp(1rem, 3vh, 2rem);
  padding-bottom: clamp(1.25rem, 3vh, 2rem);
  background-color: var(--color-canvas);
}

/* Без ленты (нет ни одного кадра) глава — заголовок с текстом: по центру */
.about:not(.about--has-ribbon) {
  justify-content: center;
  min-height: clamp(22rem, 60vh, 40rem);
}

/* ---------- шапка главы и текст ---------- */
/* Одна сетка перестраивается без дублей в разметке: до планшета кнопка —
   отдельной строкой под текстом (как на референсе), от планшета — в строке
   заголовка */
.about-top {
  position: relative;
  z-index: 2;
  flex: none;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas:
    "title line toggle"
    "lead lead lead"
    "cta cta cta";
  align-items: center;
  column-gap: clamp(0.75rem, 1.4vw, 1.5rem);
  row-gap: clamp(1rem, 2.6vh, 1.5rem);
}

.about-title {
  grid-area: title;
  margin: 0;
  white-space: nowrap;
}

.about-line {
  display: block;
  grid-area: line;
  height: 1px;
  background-color: var(--color-line);
}

/* Линия рисуется, когда reveal-система добавит .is-revealed (как в hero).
   Без JS анимация не на паузе — линия просто отрисовывается при загрузке */
.has-js .about-line {
  animation-play-state: paused;
}
.has-js .about-line.is-revealed {
  animation-play-state: running;
}

/* Текст над лентой — крупный, в три строки: не длиннее 30em */
.about-lead {
  grid-area: lead;
  max-width: 30em;
  margin: 0;
  font-size: clamp(1.25rem, 2.2vw, 2.5rem);
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: -0.02em;
  text-wrap: pretty;
  color: var(--color-ink);
}

/* Кнопка «Остановить ленту» — круглая, как стрелки «Наших работ».
   Показывается только при JS: без него лента и так стоит. Кнопка всегда
   в разметке (в том же месте на сервере и клиенте) — при гидратации
   раскладка не прыгает. Reduced motion: лента не едет — кнопки нет */
.about-toggle {
  display: none;
  grid-area: toggle;
  align-items: center;
  justify-content: center;
  width: clamp(2.5rem, 3vw, 2.875rem);
  height: clamp(2.5rem, 3vw, 2.875rem);
  padding: 0;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  background: transparent;
  color: var(--color-ink);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-premium),
    border-color var(--duration-fast) var(--ease-premium),
    color var(--duration-fast) var(--ease-premium);
}
.has-js .about-toggle {
  display: inline-flex;
}
.about-toggle:hover {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-canvas);
}
.about-toggle:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 3px;
}

.about-cta {
  grid-area: cta;
  justify-self: start;
  white-space: nowrap;
}

/* Контурный вариант пилюли (как hero-cta--outline): обводка hairline,
   орб залит эспрессо */
.about-cta--outline {
  background-color: transparent;
  border: 1px solid color-mix(in srgb, var(--color-ink) 40%, transparent);
  color: var(--color-ink);
}
.about-cta--outline:hover {
  background-color: color-mix(in srgb, var(--color-ink) 8%, transparent);
}
.about-cta--outline .btn-pill-orb {
  background-color: var(--color-ink);
  color: var(--color-canvas);
}

/* ---------- лента ---------- */
/* Сцена даёт ленте высоту, лента лежит в ней абсолютом: её высота —
   фактическая высота сцены (сцена получает её от раскладки главы, и
   процентные высоты детей не определены — та же цепочка, что у слайдеров
   «Наших работ» и «Как мы работаем») */
.about-stage {
  position: relative;
  z-index: 1;
  flex: none;
  /* Телефон: кадр почти во всю ширину экрана (≈95vw высоты → кадр 4:5
     шириной ≈76vw) — как лента референса в телефоне */
  height: clamp(15rem, 95vw, 24rem);
  margin-top: clamp(1.25rem, 3.5vh, 2rem);
}

.ribbon {
  --ribbon-gap: clamp(12px, 1.4vw, 20px);

  position: absolute;
  inset: 0;
  display: flex;
  /* Лента стоит (без JS, reduced motion, после «Остановить») — кадры
     листаются прокруткой; полосы прокрутки нет, жест не уходит за край
     страницы (назад на телефоне) */
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}
.ribbon::-webkit-scrollbar {
  display: none;
}
/* Едет: окно не прокручивается, дорожку ведёт анимация */
.ribbon.is-motion {
  overflow: hidden;
}

.ribbon-track {
  display: flex;
  flex: none;
  height: 100%;
  gap: var(--ribbon-gap);
}

/* Один круг — ширина набора со зазором (−50% ширины дорожки и половина
   зазора): вторая копия встаёт точно на место первой, стык незаметен */
.has-js .ribbon.is-motion .ribbon-track {
  will-change: transform;
  animation: ribbon-run var(--ribbon-duration, 120s) linear infinite;
}

/* Вне экрана лента стоит */
.has-js .ribbon.is-motion.is-offscreen .ribbon-track {
  animation-play-state: paused;
}

@keyframes ribbon-run {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(calc(-50% - var(--ribbon-gap) / 2), 0, 0);
  }
}

.ribbon-set {
  display: flex;
  flex: none;
  height: 100%;
  gap: var(--ribbon-gap);
}

/* Кадр — 4:5 (на референсе 354×448): ширина считается от высоты ленты */
.ribbon-card {
  flex: none;
  height: 100%;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  border-radius: clamp(12px, 1.2vw, 20px);
  background-color: var(--color-surface-alt);
}
.ribbon-card img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1.4s var(--ease-premium);
}

/* Наведение — лёгкий наезд, как на карточках «Чем мы можем помочь».
   Только на устройствах с мышью и без reduced-motion */
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .ribbon-card:hover img {
    transform: scale(1.06);
  }
}

/* ---------- адаптив ---------- */
/* Планшет: кнопка — в строке заголовка; лента и заголовок крупнее */
@media (min-width: 768px) {
  .about-top {
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    grid-template-areas:
      "title line toggle cta"
      "lead lead lead lead";
  }

  .about-title {
    font-size: clamp(2.5rem, 6.5vw, 3.5rem);
  }

  /* Планшет: кадры крупнее телефона. Высота — от ширины и от высоты экрана:
     в портрете места по вертикали много, и лента выше, чем в альбоме */
  .about-stage {
    height: clamp(16rem, max(44vw, 46vh), 32rem);
  }
}

@media (max-width: 767px) {
  .about-title {
    font-size: clamp(2rem, 9.6vw, 2.875rem);
  }

  /* Поля минимальные: лента занимает всю высоту под текстом */
  .about-top {
    --container-pad: 12px;
  }
}

/* Десктоп: глава на один экран — заголовок с текстом сверху, лента забирает
   всю высоту под ними. На низком окне лента держит минимальную высоту, и
   глава растёт; на очень высоком — упирается в потолок, и остаток места
   остаётся под ней */
@media (min-width: 1024px) {
  .about {
    justify-content: flex-start;
    /* Поля сверху и снизу — не меньше 120px; на очень высоком экране растут
       вместе с ним */
    padding-top: max(7.5rem, 8vh);
    padding-bottom: max(7.5rem, 8vh);
  }

  .about-stage {
    flex: 1 1 auto;
    height: auto;
    /* Нижний порог — 46vh: при полях по 120px лента этим порогом всё ещё
       умещает главу в экран высотой 900px (48vh выводили её на 12px выше) */
    min-height: clamp(16rem, 46vh, 30rem);
    max-height: clamp(20rem, 66vh, 46rem);
    margin-top: clamp(1.25rem, 4.5vh, 3.75rem);
    margin-bottom: auto;
  }
}

/* Reduced motion: лента не едет — кнопки «Остановить» нет */
@media (prefers-reduced-motion: reduce) {
  .has-js .about-toggle {
    display: none;
  }
}
</style>
