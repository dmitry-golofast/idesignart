<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { CSSProperties } from 'vue'

/**
 * Achievements — «Достижения»: ряд карточек с крупными числами (референс —
 * карточки под лентой в разделе About на primedecor.framer.website).
 *
 * Карточка на таупе: по центру — число (приставка и суффикс тем же кеглем)
 * и подпись к нему в скобках — мелкая, у правого верхнего края числа; внизу
 * слева — подпись показателя. На десктопе — четыре в ряд, на планшете и
 * телефоне — две.
 *
 * Число «накручивается» от нуля, когда полоса входит в экран; карточки
 * стартуют по очереди. В разметке всегда стоит итоговое значение (SSR, без
 * JS): счётчик не меняет раскладку — место числа держит невидимая копия
 * итоговой записи, а скринридер читает число один раз и уже конечным.
 *
 * Кегль числа подстраивается под карточку и длину записи (container
 * queries): «120+» с подписью «(проектов)» укладывается в строку так же,
 * как двузначное число без них; на узких карточках телефона подпись в
 * скобках не показывается.
 *
 * Показатели из CMS (items) или дефолтные.
 */

interface AchievementItemData {
  value?: number | null
  prefix?: string | null
  suffix?: string | null
  unit?: string | null
  label?: string | null
  id?: string | null
}

interface Achievement {
  id: string | null
  /** Итоговое число — его и «накручивает» счётчик */
  value: number
  /** Итоговая запись целиком: приставка, число, суффикс */
  final: string
  /** Приставка и суффикс — тем же кеглем, что и число (напр. «>», «+») */
  prefix: string
  suffix: string
  /** Итоговое число с разрядами (1 200) */
  number: string
  unit: string
  label: string
  style: CSSProperties
}

const props = defineProps<{
  items?: AchievementItemData[] | null
  // Игнорируем технические props от PageSections
  id?: string
  blockType?: string
}>()

// inheritAttrs: false — PageSections передаёт блок целиком; поля CMS,
// не объявленные пропсами, не должны попадать атрибутами в DOM
defineOptions({ inheritAttrs: false })

const DEFAULT_ITEMS: AchievementItemData[] = [
  { value: 10, unit: 'лет', label: 'практики в дизайне интерьеров' },
  { value: 120, suffix: '+', unit: 'проектов', label: 'от концепции до реализации' },
  { value: 98, suffix: '%', unit: 'клиентов', label: 'рекомендуют нас близким' },
  { value: 23, unit: 'наград', label: 'публикации и премии в дизайне' },
]

/* ---------- числа ---------- */
/* Разряды разделены узким неразрывным пробелом (1 200). Своя замена вместо
   Intl.NumberFormat: на сервере и в браузере запись одинаковая, и текст
   при гидратации не расходится */
function format(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')
}

/* Ширина записи в em — от неё зависит кегль числа. Цифры у Inter табличные
   (≈0.62em), остальные знаки — приближённо; с запасом в большую сторону,
   чтобы запись гарантированно уложилась в строку */
function widthUnits(text: string): number {
  let units = 0
  for (const ch of text) {
    if (ch === '%') units += 0.95
    else if (ch === '+' || ch === '>') units += 0.7
    else if (ch === '\u202F') units += 0.3
    else units += 0.62
  }
  return units
}

/* Подпись в скобках: кегль и отступ от числа (совпадают с .ach-unit) */
const UNIT_SIZE = 12
const UNIT_GAP = 4

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

const items = computed<Achievement[]>(() => {
  const source = Array.isArray(props.items) && props.items.length ? props.items : DEFAULT_ITEMS
  return source.map((raw) => {
    const value
      = typeof raw.value === 'number' && Number.isFinite(raw.value)
        ? Math.max(0, Math.round(raw.value))
        : 0
    const prefix = text(raw.prefix)
    const suffix = text(raw.suffix)
    const unit = text(raw.unit)
    const number = format(value)
    return {
      id: raw.id ?? null,
      value,
      final: prefix + number + suffix,
      prefix,
      suffix,
      number,
      unit,
      label: text(raw.label),
      style: {
        /* Кегль числа (см. .ach-num): доступная ширина карточки без подписи
           в скобках, делённая на ширину записи */
        '--units': Math.max(widthUnits(prefix + number + suffix), 1.1),
        '--unit-w-full': `${unit ? unit.length * 0.62 * UNIT_SIZE + UNIT_GAP : 0}px`,
      } as CSSProperties,
    }
  })
})

/* Колонки: все карточки в ряд, но не больше четырёх на десктопе и двух
   на планшете и телефоне — иначе три показателя заняли бы три четверти
   ширины, а под четвёртой осталась бы пустая ячейка */
const gridStyle = computed(
  () =>
    ({
      '--cols-wide': Math.min(items.value.length, 4),
      '--cols-narrow': Math.min(items.value.length, 2),
    }) as CSSProperties,
)

/* ---------- счётчик ---------- */
/* Показанные числа. В server render и без JS — итоговые */
const shown = ref<number[]>(items.value.map(item => item.value))

/* Число на карточке: пока счётчик не идёт (или индекс вне списка) — итоговое */
function shownNumber(i: number, fallback: number): string {
  return format(shown.value[i] ?? fallback)
}

const COUNT_DURATION = 1600
const COUNT_STAGGER = 140

const sectionEl = ref<HTMLElement | null>(null)
let frame = 0
let observer: IntersectionObserver | null = null

function play() {
  const targets = items.value.map(item => item.value)
  if (!targets.length) return
  const started = performance.now()
  if (frame) cancelAnimationFrame(frame)

  const tick = (now: number) => {
    let done = true
    shown.value = targets.map((target, i) => {
      const progress = Math.min(Math.max((now - started - i * COUNT_STAGGER) / COUNT_DURATION, 0), 1)
      if (progress < 1) done = false
      // ease-out cubic: быстро набирает и мягко доходит до итога
      return Math.round(target * (1 - Math.pow(1 - progress, 3)))
    })
    if (!done) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || !('IntersectionObserver' in window) || !sectionEl.value) return

  // До входа полосы в экран стоят нули
  shown.value = items.value.map(() => 0)
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      observer?.disconnect()
      play()
    },
    { threshold: 0.35 },
  )
  observer.observe(sectionEl.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  if (frame) cancelAnimationFrame(frame)
})
</script>

<template>
  <section ref="sectionEl" class="ach">
    <ul
      class="container-app ach-grid"
      :style="gridStyle"
    >
      <li
        v-for="(item, i) in items"
        :key="item.id ?? i"
        class="ach-card"
        :style="[item.style, { '--reveal-delay': `${i * 90}ms` }]"
        data-reveal
      >
        <!-- Скринридеру — итог одним текстом; видимое число (анимируется) скрыто -->
        <span class="sr-only">{{ item.final }}{{ item.unit ? ` ${item.unit}` : '' }}</span>

        <div
          class="ach-figure"
          aria-hidden="true"
        >
          <!-- Невидимая копия итога держит место: пока идёт счётчик, число
               растёт внутри этой ширины и раскладка не меняется -->
          <span class="ach-row ach-row--ghost">
            <span class="ach-num">{{ item.prefix }}{{ item.number }}{{ item.suffix }}</span>
            <span
              v-if="item.unit"
              class="ach-unit"
            >({{ item.unit }})</span>
          </span>
          <span class="ach-row ach-row--live">
            <span class="ach-num">{{ item.prefix }}{{ shownNumber(i, item.value) }}{{ item.suffix }}</span>
            <span
              v-if="item.unit"
              class="ach-unit"
            >({{ item.unit }})</span>
          </span>
        </div>

        <p
          v-if="item.label"
          class="ach-label"
        >
          {{ item.label }}
        </p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
/* Полоса идёт следом за главой «О нас» (BlocksAboutRibbon): сверху —
   небольшой отступ (вместе с нижним полем главы — как на референсе),
   снизу — воздух перед следующей главой */
.ach {
  --ach-gap: clamp(12px, 1.4vw, 20px);

  padding-top: clamp(1.25rem, 5vh, 3.5rem);
  padding-bottom: clamp(2rem, 9vh, 6rem);
  background-color: var(--color-canvas);
}

.ach-grid {
  display: grid;
  grid-template-columns: repeat(var(--cols-narrow, 2), minmax(0, 1fr));
  gap: var(--ach-gap);
  margin-block: 0;
  list-style: none;
}

.ach-card {
  --pad: clamp(1rem, 1.7vw, 1.5rem);
  --ach-max: 4.5rem;

  container-type: inline-size;
  display: flex;
  flex-direction: column;
  min-height: clamp(8.5rem, 27vh, 15rem);
  padding: var(--pad);
  border-radius: clamp(14px, 1.4vw, 24px);
  background-color: var(--color-surface-alt);
}

/* ---------- число ---------- */
.ach-figure {
  position: relative;
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}

.ach-row {
  display: inline-flex;
  align-items: flex-start;
  white-space: nowrap;
}
.ach-row--ghost {
  visibility: hidden;
}
/* Живое число лежит на копии итога: растёт слева, подпись в скобках едет
   за ним — к концу счёта записи совпадают */
.ach-row--live {
  position: absolute;
  inset: 0 auto auto 0;
}

/* Кегль: не больше --ach-max и такой, чтобы запись (число и подпись
   в скобках) уложилась в карточку одной строкой. Первый fallback — для
   браузеров без container query units */
.ach-num {
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 6vw, 6rem);
  font-size: min(var(--ach-max), calc(0.94 * (100cqw - var(--unit-w, var(--unit-w-full, 0px))) / var(--units, 1.2)));
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  color: var(--color-ink);
}

/* Подпись в скобках — у правого верхнего края числа */
.ach-unit {
  margin-top: 0.5em;
  margin-left: 0.25rem;
  font-size: var(--text-micro);
  font-weight: 600;
  line-height: 1.3;
  color: var(--color-ink);
}

.ach-label {
  margin: clamp(0.75rem, 4vh, 2.5rem) 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--color-ink-muted);
}

/* Узкая карточка (телефон): подписи в скобках нет — иначе длинному числу
   («120+») не остаётся кегля. Место под неё число тоже не резервирует */
@container (max-width: 219px) {
  .ach-unit {
    display: none;
  }
  .ach-num {
    --unit-w: 0px;
  }
}

@media (min-width: 768px) {
  .ach-card {
    --ach-max: 6rem;
  }

  .ach-label {
    font-size: 1rem;
  }
}

/* Последняя карточка без пары — на всю строку (3 показателя: 2 + 1) */
@media (max-width: 1023px) {
  .ach-card:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
}

@media (min-width: 1024px) {
  .ach-grid {
    grid-template-columns: repeat(var(--cols-wide, 4), minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  /* Отступы по краям минимальные — как у соседних глав */
  .ach-grid {
    --container-pad: 12px;
  }

  /* Карточки в две колонки теснее: высоту задаёт содержимое (число и
     подпись), а не доля экрана — иначе между ними пустота */
  .ach-card {
    min-height: 8.5rem;
  }
}
</style>
