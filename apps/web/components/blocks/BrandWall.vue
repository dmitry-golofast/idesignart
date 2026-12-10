<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { CSSProperties } from 'vue'
import type { Media } from '#shared/types/payload'

/**
 * BrandWall — «Бренды»: бегущая стена логотипов (социальное доказательство —
 * ставится сразу за первым экраном).
 *
 * Несколько строк логотипов, каждая уходит за оба края экрана; соседние
 * строки едут в противоположные стороны, у краёв логотипы растворяются.
 * Строки разделены hairline, логотипы в строке — тонкими вертикальными
 * линиями, которые едут вместе с логотипами.
 *
 * Каждая строка бесконечная: дорожка из двух одинаковых наборов едет и
 * сдвигается ровно на ширину набора, поэтому стык незаметен. Движение —
 * CSS-animation (compositor), с постоянной скоростью: длительность считается
 * от измеренной ширины набора. Вне экрана стена стоит.
 *
 * Стена едет сама, остановить её кнопкой нельзя; на устройствах с мышью
 * строка стоит, пока на ней курсор. Без JS и при prefers-reduced-motion
 * стена не едет никогда: строки листаются прокруткой.
 *
 * При смене ширины экрана стена на миг останавливается: сдвиг анимации
 * переносится в scrollLeft без скачка, а после пересчёта анимация
 * продолжает с того же места (отрицательная задержка).
 *
 * Логотипы — ручной выбор из CMS (items) либо базовый набор. Без единого
 * логотипа блока нет.
 */

interface BrandItemData {
  image?: number | Media | null
  name?: string | null
  id?: string | null
}

/** Логотип: адрес, название, пропорции файла и множитель кегля */
interface Logo {
  key: string
  src: string
  name: string
  width: number
  height: number
  /** Кегль относительно базовой высоты: компактные знаки (квадратные, в два этажа) показываются крупнее длинных словесных */
  k: number
  /** Загруженный в CMS: приводится к одному цвету на лету */
  uploaded: boolean
}

const props = defineProps<{
  title?: string | null
  rows?: number | null
  items?: BrandItemData[] | null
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

const DEFAULT_TITLE = 'Бренды, с которыми мы работаем'

const titleText = computed(() => str(props.title, DEFAULT_TITLE))
const headingId = useId()

/* ---------- базовый набор ---------- */
/* Популярные в России бренды мебели (подборка на декабрь 2026) — в порядке
   показа: фабрики и магазины, затем сон и российский дизайн, затем
   итальянский премиум (при трёх строках на каждую — своя строка).
   Логотипы взяты с официальных сайтов, перекрашены в эспрессо и обрезаны по
   содержимому; файлы — public/images/brands.
   [файл без расширения, название, ширина, высота, множитель кегля] */
type BrandSeed = [file: string, name: string, width: number, height: number, k?: number]

const BRAND_DIR = '/images/brands'

/* Логотипы базового набора, оставшиеся растром: исходно их не удалось достать вектором */
const RASTER_BRANDS = new Set(['asketik', 'binohome', 'minotti', 'cassina', 'flexform'])

const DEFAULT_BRANDS: Logo[] = ([
  ['shatura', 'Шатура', 215, 46, 1.1],
  ['stolplit', 'Столплит', 186, 26.9],
  ['dyatkovo', 'Дятьково', 149.9, 32, 1.05],
  ['triya', 'ТриЯ', 77, 66, 1.9],
  ['mrdoors', 'Mr.Doors', 248, 32],
  ['angstrem', 'Ангстрем', 212, 28, 1.05],
  ['mnogomebeli', 'Много мебели', 341.2, 32],
  ['divanru', 'Divan.ru', 175, 33.3, 1.15],
  ['hoff', 'Hoff', 79, 40, 1.25],
  ['askona', 'Askona', 148.7, 33.9, 1.1],
  ['ormatek', 'Ormatek', 153, 22, 0.95],
  ['dantone', 'Dantone Home', 232, 51],
  ['delo', 'Delo', 228.4, 85.1, 1.15],
  ['archpole', 'Archpole', 155, 28],
  ['yaratam', 'Yaratam', 406.8, 80.7],
  ['binohome', 'Bino Home', 640, 304, 1.2],
  ['asketik', 'Asketik', 240, 22, 0.95],
  ['poliform', 'Poliform', 113.3, 24],
  ['minotti', 'Minotti', 240, 55],
  ['molteni', 'Molteni&C', 106, 18, 1.1],
  ['cassina', 'Cassina', 272, 272, 1.9],
  ['bebitalia', 'B&B Italia', 62, 50, 1.35],
  ['flexform', 'Flexform', 298, 48, 0.9],
  ['natuzzi', 'Natuzzi', 106.6, 18.4, 0.9],
  ['giorgetti', 'Giorgetti', 362.2, 78.1, 1.1],
  ['baxter', 'Baxter', 108, 76.9, 1.3],
  ['rimadesio', 'Rimadesio', 102, 18, 1.1],
] as BrandSeed[]).map(([file, name, width, height, k]) => ({
  key: file,
  src: `${BRAND_DIR}/${file}.${RASTER_BRANDS.has(file) ? 'png' : 'svg'}`,
  name,
  width,
  height,
  k: k ?? 1,
  uploaded: false,
}))

/* ---------- логотипы: ручной выбор из CMS либо базовый набор ---------- */
const absUrl = (url?: string | null) =>
  url ? (url.startsWith('http') ? url : `${payloadBase}${url}`) : ''

const manualLogos = computed<Logo[]>(() =>
  (props.items ?? [])
    .map((item, i) => {
      const media = populated(item.image ?? null)
      return {
        key: `m-${i}`,
        src: absUrl(media?.url),
        name: str(item.name, media?.alt ?? ''),
        width: media?.width || 1,
        height: media?.height || 1,
        k: 1,
        uploaded: true,
      }
    })
    .filter(logo => Boolean(logo.src)),
)

const logos = computed<Logo[]>(() => (manualLogos.value.length ? manualLogos.value : DEFAULT_BRANDS))

/* ---------- строки ---------- */
const MIN_ROWS = 2
const MAX_ROWS = 5

/* Строк столько, сколько задано, но не больше, чем нужно, чтобы в каждой было хотя бы по одному логотипу */
const rowCount = computed(() => {
  const total = logos.value.length
  const wanted = Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.round(Number(props.rows) || 3)))
  return Math.max(1, Math.min(wanted, total))
})

/* Логотипы раскладываются по строкам по порядку, строки равные (10 на 3 строки — 4, 4, 2) */
const rowLogos = computed<Logo[][]>(() => {
  const size = Math.ceil(logos.value.length / rowCount.value)
  return Array.from({ length: rowCount.value }, (_, r) => logos.value.slice(r * size, (r + 1) * size))
})

/* Набор строки повторяется, пока не станет шире экрана: на любом мониторе
   за вторым копией набора не показывается пустота */
const MAX_REPEATS = 12
const repeats = ref<number[]>([])

const repeatCount = (r: number) => repeats.value[r] ?? 1

function repeatRow(row: Logo[], r: number) {
  const cells: { logo: Logo, key: string }[] = []
  for (let n = 0; n < repeatCount(r); n++) {
    for (const logo of row) cells.push({ logo, key: `${n}-${logo.key}` })
  }
  return cells
}

/* ---------- движение ---------- */
/* Скорость строки, px/с: на телефоне ячейки мельче — и стена медленнее */
const SPEED_DESKTOP = 34
const SPEED_MOBILE = 22

/** 'scroll' — стена стоит и листается прокруткой (без JS, reduced motion и
 *  на время пересчёта при смене ширины экрана); 'motion' — едет. До
 *  монтирования — 'scroll': так серверный рендер совпадает с первым
 *  клиентским */
const mode = ref<'scroll' | 'motion'>('scroll')
const playing = computed(() => mode.value === 'motion')
/** Стена может ехать (не reduced motion) — становится известно на клиенте */
const canPlay = ref(false)
const inView = ref(false)
const trackStyles = ref<Record<number, CSSProperties>>({})

let speed = SPEED_DESKTOP
/** Ширина одного круга по строкам — измеряется после раскладки */
const loops: number[] = []
/** Строки, которым уже выдан исходный сдвиг */
const phased: boolean[] = []

const sectionEl = ref<HTMLElement | null>(null)
const rowEls: HTMLElement[] = []
let viewObserver: IntersectionObserver | null = null
let resizeFrame = 0
let disposed = false
let preloadObserver: IntersectionObserver | null = null

/* ---------- загрузка логотипов ---------- */
/* Нативный lazy здесь ненадёжен: логотипы лежат в прокручиваемой строке за
   краем экрана, и браузер держит их непогруженными, пока они не въедут в кадр.
   Поэтому все логотипы грузятся заранее, как только блок подходит к экрану */
const preload = ref(false)

function setRowEl(el: unknown, r: number) {
  if (el instanceof HTMLElement) rowEls[r] = el
}

/* Длительность одного круга — от фактической ширины набора: скорость строки
   не зависит от числа и размера логотипов */
function measure() {
  const next = { ...trackStyles.value }
  rowEls.forEach((view, r) => {
    const set = view.firstElementChild?.firstElementChild as HTMLElement | null
    if (!set) return
    const loop = set.getBoundingClientRect().width
    if (!loop) return
    loops[r] = loop
    next[r] = { ...next[r], '--wall-duration': `${loop / speed}s` } as CSSProperties
  })
  trackStyles.value = next
}

/* Повторы в наборах: по ширине ячейки и экрана */
function fit() {
  const cellW = rowEls[0]?.querySelector<HTMLElement>('.brands-cell')?.offsetWidth
  if (!cellW) return
  const need = window.innerWidth + cellW
  repeats.value = rowLogos.value.map(row =>
    Math.min(MAX_REPEATS, Math.max(1, Math.ceil(need / (cellW * row.length)))),
  )
}

/* Исходный сдвиг строки — доля круга. Строки, что едут в одну сторону (через
   одну), начинают не вровень, а вполячейки друг от друга: разделители не
   стоят строго друг под другом. Сдвиг выдаётся один раз, дальше строка едет
   из того места, где остановилась */
const phaseOf = (r: number) => (Math.floor(r / 2) * 0.5) % 1

function applyPhase() {
  rowEls.forEach((view, r) => {
    const loop = loops[r] || 0
    if (loop && phaseOf(r) && !phased[r]) {
      phased[r] = true
      view.scrollLeft = Math.round(loop * phaseOf(r))
    }
  })
}

/* Остановить: сдвиг анимации переносится в scrollLeft. Обе смены — в одной
   задаче, до следующего кадра: логотипы остаются на месте */
function stop() {
  for (const view of rowEls) {
    const track = view.firstElementChild as HTMLElement | null
    if (!track) continue
    const transform = getComputedStyle(track).transform
    view.scrollLeft = transform && transform !== 'none' ? Math.abs(new DOMMatrixReadOnly(transform).m41) : 0
  }
  mode.value = 'scroll'
}

/* Запустить: анимация продолжает с места, до которого долистали, —
   отрицательная задержка равна времени, которое строка уже прошла. Обратная
   строка едет от конца круга к началу, поэтому прошедшее время считается
   от конца */
function start() {
  const next: Record<number, CSSProperties> = {}
  rowEls.forEach((view, r) => {
    const loop = loops[r] || 0
    const offset = loop ? view.scrollLeft % loop : 0
    const passed = offset / speed
    const whole = loop / speed
    next[r] = { ...trackStyles.value[r], animationDelay: `${r % 2 ? passed - whole : -passed}s` }
    view.scrollLeft = 0
  })
  trackStyles.value = next
  mode.value = 'motion'
}

/* Экран изменился — ширина набора другая: длительность пересчитывается,
   место в строках сохраняется */
async function remeasure() {
  const wasPlaying = playing.value
  if (wasPlaying) stop()
  speed = window.innerWidth < 1024 ? SPEED_MOBILE : SPEED_DESKTOP
  fit()
  await nextTick()
  if (disposed) return
  measure()
  if (wasPlaying) start()
}

function onResize() {
  if (resizeFrame) return
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0
    remeasure()
  })
}

onMounted(async () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  await remeasure()
  if (disposed) return
  canPlay.value
    = !reduced && rowEls.length > 0 && loops.length >= rowEls.length && loops.slice(0, rowEls.length).every(Boolean)
  if (canPlay.value) {
    // Запуск — через start(): он переводит исходный сдвиг строки в задержку анимации
    applyPhase()
    start()
  }

  if (!('IntersectionObserver' in window) || !sectionEl.value) return

  // Стена едет, только пока блок в экране
  viewObserver = new IntersectionObserver(
    ([entry]) => {
      if (entry) inView.value = entry.isIntersecting
    },
    { rootMargin: '-1px 0px -1px 0px' },
  )
  viewObserver.observe(sectionEl.value)

  preloadObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      preload.value = true
      preloadObserver?.disconnect()
    },
    { rootMargin: '400px' },
  )
  preloadObserver.observe(sectionEl.value)

  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  disposed = true
  viewObserver?.disconnect()
  preloadObserver?.disconnect()
  window.removeEventListener('resize', onResize)
  if (resizeFrame) cancelAnimationFrame(resizeFrame)
})
</script>

<template>
  <section
    ref="sectionEl"
    class="brands"
    :aria-labelledby="headingId"
  >
    <div class="container-app brands-top">
      <h2
        :id="headingId"
        class="brands-title"
        data-reveal
      >
        {{ titleText }}
      </h2>
    </div>

    <!-- Скринридеру — названия одним статичным списком; сама стена — декоративная -->
    <ul
      v-if="logos.length"
      class="sr-only"
    >
      <li
        v-for="logo in logos"
        :key="logo.key"
      >
        {{ logo.name }}
      </li>
    </ul>

    <!-- Стена: каждая строка — окно во всю ширину экрана, внутри — дорожка из двух наборов -->
    <div
      v-if="logos.length"
      class="brands-stage"
      aria-hidden="true"
      data-reveal="fade"
      style="--reveal-delay: 200ms"
    >
      <div
        v-for="(row, r) in rowLogos"
        :key="r"
        :ref="el => setRowEl(el, r)"
        class="brands-row"
        :class="{ 'is-motion': playing, 'is-offscreen': !inView, 'is-reverse': r % 2 === 1 }"
      >
        <div
          class="brands-track"
          :style="trackStyles[r]"
        >
          <!-- Вторая копия набора — только для бесшовного круга -->
          <div
            v-for="copy in 2"
            :key="copy"
            class="brands-set"
          >
            <div
              v-for="cell in repeatRow(row, r)"
              :key="`${copy}-${cell.key}`"
              class="brands-cell"
              :style="{ '--k': cell.logo.k }"
            >
              <!-- width/height — пропорции файла: логотип вписывается в ячейку
                   и не меняет раскладку, пока грузится -->
              <img
                class="brands-logo"
                :class="{ 'brands-logo--uploaded': cell.logo.uploaded }"
                :src="cell.logo.src"
                alt=""
                :width="cell.logo.width"
                :height="cell.logo.height"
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
 * Полоса на креме: шапка (один заголовок, без линии) и стена строк
 * во всю ширину экрана
 * ========================================================= */
.brands {
  padding-top: clamp(2.5rem, 7vh, 5rem);
  padding-bottom: clamp(2rem, 6vh, 4.25rem);
  background-color: var(--color-canvas);
}

/* ---------- шапка ---------- */
.brands-top {
  margin-bottom: clamp(1.25rem, 3.5vh, 2.25rem);
}

.brands-title {
  margin: 0;
  font-size: clamp(1.25rem, 2.1vw, 2.25rem);
  text-wrap: balance;
}

/* ---------- стена ---------- */
.brands-stage {
  --wall-row-h: clamp(4.75rem, 12.5vh, 7.25rem);
  --wall-cell-w: clamp(11.5rem, 16.5vw, 17.5rem);
  --wall-logo-h: clamp(1.25rem, 2.9vh, 1.9rem);
  --wall-fade: clamp(2rem, 8vw, 9rem);

  /* У краёв логотипы и линии растворяются в фон */
  -webkit-mask-image: linear-gradient(
    to right,
    transparent,
    #000 var(--wall-fade),
    #000 calc(100% - var(--wall-fade)),
    transparent
  );
  mask-image: linear-gradient(
    to right,
    transparent,
    #000 var(--wall-fade),
    #000 calc(100% - var(--wall-fade)),
    transparent
  );
}

.brands-row {
  display: flex;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  border-top: 1px solid var(--color-line);
}
.brands-row:last-child {
  border-bottom: 1px solid var(--color-line);
}
.brands-row::-webkit-scrollbar {
  display: none;
}
/* Едет: окно не прокручивается, дорожку ведёт анимация */
.brands-row.is-motion {
  overflow: hidden;
}

.brands-track {
  display: flex;
  /* Flex-элемент строки: ширина — по содержимому (два набора). Иначе дорожка
     растянулась бы на ширину экрана, и −50% ключевого кадра считались бы
     не от ширины набора */
  flex: none;
  height: var(--wall-row-h);
}

/* Один круг — ровно ширина набора (−50% ширины дорожки): вторая копия
   встаёт точно на место первой, стык незаметен. Нечётные строки едут назад */
.has-js .brands-row.is-motion .brands-track {
  will-change: transform;
  animation: brands-run var(--wall-duration, 120s) linear infinite;
}
.has-js .brands-row.is-motion.is-reverse .brands-track {
  animation-direction: reverse;
}

/* Вне экрана стена стоит */
.has-js .brands-row.is-motion.is-offscreen .brands-track {
  animation-play-state: paused;
}

@keyframes brands-run {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-50%, 0, 0);
  }
}

.brands-set {
  display: flex;
  flex: none;
  height: 100%;
}

.brands-cell {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--wall-cell-w);
  height: 100%;
  padding-inline: clamp(1.25rem, 2.2vw, 2.5rem);
  /* Фон ячейки — внутри дорожки: в него вписываются загруженные логотипы */
  background-color: var(--color-canvas);
  border-right: 1px solid color-mix(in srgb, var(--color-line) 70%, transparent);
}

.brands-logo {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: calc(var(--wall-logo-h) * var(--k, 1));
  object-fit: contain;
  opacity: 0.62;
  transition: opacity var(--duration-base) var(--ease-premium);
}

/* Загруженный логотип — цветной: убрать цвет, белое слить с фоном */
.brands-logo--uploaded {
  filter: grayscale(1);
  mix-blend-mode: multiply;
}

/* Наведение — логотип проявляется, строка останавливается. Только на
   устройствах с мышью и без reduced-motion */
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .brands-cell:hover .brands-logo {
    opacity: 1;
  }
  .has-js .brands-row.is-motion:hover .brands-track {
    animation-play-state: paused;
  }
}

/* ---------- адаптив ---------- */
@media (max-width: 767px) {
  /* Поля по краям минимальные — как у соседних глав */
  .brands-top {
    --container-pad: 12px;
  }

  .brands-title {
    font-size: clamp(1.125rem, 5vw, 1.5rem);
  }

  .brands-stage {
    --wall-row-h: clamp(4.25rem, 11.5vh, 5.5rem);
    --wall-cell-w: clamp(10.5rem, 46vw, 13rem);
    --wall-logo-h: clamp(1.125rem, 2.4vh, 1.5rem);
    /* Узкий экран: растворение шире — иначе край читается как обрез */
    --wall-fade: clamp(3.25rem, 8vw, 9rem);
  }
}
</style>
