<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { CSSProperties } from 'vue'

/**
 * SilkBackdrop — анимированный шёлк: полупрозрачные ленты на фоне тёмных
 * глав («Чем мы можем помочь», «Портфолио»).
 *
 * Каждая лента — отдельный <svg> с осевой линией-«штрихом»: поперечный
 * градиент «атлас» (свет по краям, темнее в середине), узкая «складка» у
 * края, продольная маска на концах (края растворяются), размытый ореол и
 * тонкий блик по краю. Рисунок растягивается на блок (preserveAspectRatio
 * none), поэтому геометрия задаётся в одном поле 1440×900.
 *
 * Движение — CSS-transform: слой медленно идёт по своей диагонали и чуть
 * масштабируется, ease-in-out alternate — без скачков на развороте. Слои
 * шире блока на 7% с каждой стороны, так что край рисунка не показывается.
 *
 * Вне экрана шёлк стоит (IntersectionObserver): движение всё равно не видно,
 * а размытие ореола и стекло карточек над ним пересчитываются каждый кадр.
 * Без JS шёлк виден и движется сразу; при prefers-reduced-motion статичен.
 *
 * Корень позиционируется сам (absolute, во весь родителя); место в порядке
 * наложения блок задаёт классом извне (z-index).
 */
type Vec3 = [number, number, number]
type Vec4 = [number, number, number, number]

/** Одна лента шёлка */
export interface SilkRibbon {
  /** Уникальный внутри набора ключ — попадает в id градиентов и масок */
  key: string
  /** Осевая линия ленты, viewBox 1440×900 */
  d: string
  /** Точка в середине линии и единичная нормаль в ней — от них считаются оси градиентов */
  mid: [number, number]
  normal: [number, number]
  /** Толщина ленты и её размытого ореола, единицы viewBox */
  band: number
  halo: number
  /** Концы ленты — ось продольной маски (x1 y1 x2 y2) */
  ends: Vec4
  /** Длительность одной фазы движения, секунды */
  duration?: number
  /** Задержка проявления слоя, секунды */
  delay?: number
  /** Крайние положения движения: [смещение x %, смещение y %, масштаб] — от и до */
  drift?: [Vec3, Vec3]
}

const props = defineProps<{
  layers: SilkRibbon[]
  /** Яркость лент — множитель прозрачностей (1 — как в «Чем мы можем помочь»).
   *  Когда ленты видны только узкими полосами, им нужно больше света */
  intensity?: number
}>()

/** Движение по умолчанию: ход вправо-вниз с лёгким наездом */
const DEFAULT_DRIFT: [Vec3, Vec3] = [
  [-2, -1.5, 1.02],
  [2, 1.5, 1.06],
]

/* Id уникальны для каждого экземпляра: на странице несколько шёлковых фонов */
const uid = useId()

/* Прозрачности «атласа»: свет по краям, темнее в середине */
const BAND_STOPS = [0.14, 0.3, 0.08, 0.3, 0.12]

const ribbons = computed(() => {
  const strength = props.intensity ?? 1
  const opacity = (base: number) => Math.round(Math.min(1, base * strength) * 100) / 100
  return props.layers.map((r) => {
    const half = r.band / 2
    const at = (k: number): [number, number] => [
      r.mid[0] + r.normal[0] * k,
      r.mid[1] + r.normal[1] * k,
    ]
    const axis: Vec4 = [...at(-half), ...at(half)]
    const fold: Vec4 = [...at(-half * 0.28), ...at(half * 1.24)]
    const [from, to] = r.drift ?? DEFAULT_DRIFT
    const style = {
      '--silk-fx': `${from[0]}%`,
      '--silk-fy': `${from[1]}%`,
      '--silk-fs': from[2],
      '--silk-tx': `${to[0]}%`,
      '--silk-ty': `${to[1]}%`,
      '--silk-ts': to[2],
      '--silk-duration': `${r.duration ?? 26}s`,
      '--silk-delay': `${r.delay ?? 0.5}s`,
      '--silk-halo': opacity(0.06),
    } as CSSProperties
    return {
      ...r,
      id: `${uid}-${r.key}`,
      axis,
      fold,
      /* Сдвиг блика к краю ленты — по нормали от осевой линии */
      edge: [r.normal[0] * half * 0.9, r.normal[1] * half * 0.9],
      style,
      bandStops: BAND_STOPS.map(opacity),
      foldOpacity: opacity(0.24),
    }
  })
})

/* Вне экрана — пауза. Класс ставится только на клиенте: разметка первого
   рендера одинакова на сервере и на клиенте */
const rootEl = ref<HTMLElement | null>(null)
const inView = ref(false)
let io: IntersectionObserver | null = null

onMounted(() => {
  if (!('IntersectionObserver' in window)) {
    inView.value = true
    return
  }
  io = new IntersectionObserver(
    ([entry]) => {
      if (entry) inView.value = entry.isIntersecting
    },
    // Касание краем — не появление: блок, стоящий ровно за кромкой экрана
    // (следующая глава на верху страницы), считается вне экрана
    { rootMargin: '-1px 0px -1px 0px' },
  )
  if (rootEl.value) io.observe(rootEl.value)
})

onBeforeUnmount(() => {
  io?.disconnect()
})
</script>

<template>
  <div
    ref="rootEl"
    class="silk"
    :class="{ 'is-inview': inView }"
    aria-hidden="true"
  >
    <svg
      v-for="r in ribbons"
      :key="r.key"
      class="silk-layer"
      :style="r.style"
      viewBox="0 0 1440 900"
      preserveAspectRatio="none"
      focusable="false"
    >
      <defs>
        <!-- Поперечный градиент ленты — «атлас»: свет по краям, темнее в середине -->
        <linearGradient
          :id="`${r.id}-band`"
          gradientUnits="userSpaceOnUse"
          :x1="r.axis[0]"
          :y1="r.axis[1]"
          :x2="r.axis[2]"
          :y2="r.axis[3]"
        >
          <stop offset="0" stop-color="#f5dfc2" :stop-opacity="r.bandStops[0]" />
          <stop offset=".2" stop-color="#fff8ed" :stop-opacity="r.bandStops[1]" />
          <stop offset=".5" stop-color="#e9cfa6" :stop-opacity="r.bandStops[2]" />
          <stop offset=".8" stop-color="#fff8ed" :stop-opacity="r.bandStops[3]" />
          <stop offset="1" stop-color="#f5dfc2" :stop-opacity="r.bandStops[4]" />
        </linearGradient>
        <!-- «Складка»: узкий яркий прожилок у края ленты -->
        <linearGradient
          :id="`${r.id}-fold`"
          gradientUnits="userSpaceOnUse"
          :x1="r.fold[0]"
          :y1="r.fold[1]"
          :x2="r.fold[2]"
          :y2="r.fold[3]"
        >
          <stop offset=".2" stop-color="#fff8ed" stop-opacity="0" />
          <stop offset=".5" stop-color="#fff8ed" :stop-opacity="r.foldOpacity" />
          <stop offset=".8" stop-color="#fff8ed" stop-opacity="0" />
        </linearGradient>
        <!-- Продольная маска: концы ленты растворяются -->
        <linearGradient
          :id="`${r.id}-ends`"
          gradientUnits="userSpaceOnUse"
          :x1="r.ends[0]"
          :y1="r.ends[1]"
          :x2="r.ends[2]"
          :y2="r.ends[3]"
        >
          <stop offset="0" stop-color="#000" />
          <stop offset=".2" stop-color="#fff" />
          <stop offset=".8" stop-color="#fff" />
          <stop offset="1" stop-color="#000" />
        </linearGradient>
        <mask
          :id="`${r.id}-mask`"
          maskUnits="userSpaceOnUse"
          x="-500"
          y="-500"
          width="2440"
          height="1900"
        >
          <rect
            x="-500"
            y="-500"
            width="2440"
            height="1900"
            :fill="`url(#${r.id}-ends)`"
          />
        </mask>
        <filter
          :id="`${r.id}-blur`"
          filterUnits="userSpaceOnUse"
          x="-500"
          y="-500"
          width="2440"
          height="1900"
        >
          <feGaussianBlur stdDeviation="20" />
        </filter>
      </defs>

      <!-- Ореол (размытая широкая подложка), лента, складка и блик по краю -->
      <path
        class="silk-halo"
        :d="r.d"
        :stroke-width="r.halo"
        :mask="`url(#${r.id}-mask)`"
        :filter="`url(#${r.id}-blur)`"
      />
      <path
        class="silk-band"
        :d="r.d"
        :stroke-width="r.band"
        :stroke="`url(#${r.id}-band)`"
        :mask="`url(#${r.id}-mask)`"
      />
      <path
        class="silk-fold"
        :d="r.d"
        :stroke-width="r.band * 0.42"
        :stroke="`url(#${r.id}-fold)`"
        :mask="`url(#${r.id}-mask)`"
      />
      <path
        class="silk-edge"
        :d="r.d"
        :transform="`translate(${r.edge[0]} ${r.edge[1]})`"
        :mask="`url(#${r.id}-mask)`"
      />
    </svg>
  </div>
</template>

<style scoped>
.silk {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* Слои шире блока (запас 7% на сторону): движение и масштаб ленты
   не подставляют край рисунка. Крайние положения движения — переменные
   слоя, поэтому одна пара ключей служит всем лентам */
.silk-layer {
  position: absolute;
  inset: -7%;
  will-change: transform;
  /* silk-in — проявление слоя (с задержкой), silk-flow — бесконечное
     движение в обе стороны */
  animation:
    silk-in 1.8s var(--ease-premium) var(--silk-delay) backwards,
    silk-flow var(--silk-duration) var(--ease-in-out) infinite alternate;
}

.silk path {
  fill: none;
  stroke-linecap: butt;
}

.silk-halo {
  stroke: #f5dfc2;
  stroke-opacity: var(--silk-halo, 0.06);
}

/* Блик по краю ленты — тонкий и не растягивается с рисунком */
.silk-edge {
  stroke: #fff8ed;
  stroke-opacity: 0.6;
  stroke-width: 1.4;
  vector-effect: non-scaling-stroke;
}

@keyframes silk-in {
  from {
    opacity: 0;
  }
}

@keyframes silk-flow {
  from {
    transform: translate3d(var(--silk-fx), var(--silk-fy), 0) scale(var(--silk-fs));
  }
  to {
    transform: translate3d(var(--silk-tx), var(--silk-ty), 0) scale(var(--silk-ts));
  }
}

/* Вне экрана шёлк стоит. .has-js — только при JS: без него is-inview
   никто не поставит, и шёлк остался бы на паузе навсегда */
.has-js .silk:not(.is-inview) .silk-layer {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .silk-layer {
    animation: none;
  }
}
</style>
