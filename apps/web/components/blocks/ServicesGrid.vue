<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { CSSProperties } from 'vue'
import type { Media, Service } from '#shared/types/payload'
import type { SilkRibbon } from '~/components/SilkBackdrop.vue'

/**
 * ServicesGrid — блок «Чем мы можем помочь» (редизайн v7, «стеклянный коллаж»).
 *
 * Фон блока — панорама гостиной во всю секцию в тёмном тоне «на сумерках»
 * (статичный ассет bg-panorama.webp); поверх медленно текут по диагонали
 * полупрозрачные шёлковые ленты (SilkBackdrop; геометрия слоёв — в SILK).
 *
 * Контент — три колонки разной ширины, карточки на разных уровнях:
 *   l — заголовок главы и под ним одна большая карточка (главный акцент);
 *   m — услуги с чётными номерами, колонка прижата к верху;
 *   r — услуги с нечётными номерами, опущена и доходит до низа.
 * Номер услуги — её порядок в CMS (order): первая услуга становится большой
 * карточкой. Пяти услугам соответствует композиция «1 большая, 2 средние,
 * 2 малые»; с большим количеством колонки просто наполняются — карточки
 * становятся ниже, но пропорции остаются разными (доли высоты — COL_GROW).
 *
 * Карточка — стекло (backdrop-filter) с фото услуги и «листовым» углом:
 * слева номер, название и tagline, в правом нижнем углу — орб-стрелка;
 * справа — фото с растворяющимся краем. Анатомия подстраивается под
 * фактический размер карточки (container queries по высоте и ширине):
 * полная, компактная, узкая (без tagline), полоса и наложение (узкие
 * карточки телефона: фото во всю карточку, текст поверх затемнения).
 *
 * Движение:
 *   - фон проявляется с наездом камеры, шёлк — следом;
 *   - заголовок и карточки выезжают «из глубины» (ниже и мельче) каскадом
 *     по номерам услуг;
 *   - наведение: карточка увеличивается, остальные отступают (мельче и
 *     прозрачнее), фото в карточке плавно приближается.
 * Прозрачность и трансформации живут на самих карточках, а не на обёртках:
 * предок с opacity < 1 — backdrop root, и стекло на время анимации теряло
 * бы размытие. Появление — animation (а не transition), поэтому после
 * каскада transform карточки свободен для наведения.
 *
 * Вертикальная раскладка (до 1024px — планшет и телефон): заголовок и
 * большая карточка во всю ширину, ниже — те же две колонки m и r рядом,
 * правая со сдвигом вниз. Высоты карточек — чередование крупных и
 * компактных блоков (COL_STACK). На планшете вертикально (768–1023px,
 * высота от 960px) карточки делят высоту экрана, и блок умещается в него
 * целиком — как трёхколоночная композиция; на телефоне и планшете
 * горизонтально карточки крупнее, секция растёт вместе с ними.
 *
 * Высота блока — весь вьюпорт, контент — с небольшими полями сверху и
 * снизу (см. .svc-full).
 *
 * Данные: услуги из Payload через useServices() либо через props.
 */
// inheritAttrs: false — в старых данных CRM-страниц может остаться поле
// description; компонент от него больше не зависит и не рендерит его.
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  services?: Service[]
  title?: string
  /** Поле блока из CMS. Не используется: фон — статичный арт (как в v6).
   *  Объявлено, чтобы PageSections и /services могли передавать его —
   *  иначе поле попало бы атрибутом в DOM */
  bgImage?: number | Media | null
  /** Блок — первый на странице и стоит в потоке под шапкой (/services):
   *  занимает экран минус её высоту — как блоки первого экрана
   *  (HeroSection) */
  firstScreen?: boolean
}>()

const pad = (n: number) => String(n).padStart(2, '0')

/* ---------- данные: услуги ---------- */
// Если услуги не переданы — тянем опубликованные featured.
// cardImage — связь Payload (number | Media), сужаем до объекта.
const payloadBase = useRuntimeConfig().public.payloadApiUrl as string

const { data } = useServices({ featuredOnly: !props.services?.length })

const services = computed(() =>
  (props.services?.length ? props.services : (data.value?.docs || []))
    .map(s => ({ ...s, cardImage: populated(s.cardImage) })),
)

function imageUrl(media: { url?: string | null } | null | undefined): string | null {
  const url = media?.url
  if (!url) return null
  return url.startsWith('http') ? url : `${payloadBase}${url}`
}

/** Заголовок главы: последнее слово уходит на вторую строку — акцентную */
const titleParts = computed(() => {
  const t = (props.title || 'Чем мы можем помочь').trim()
  const cut = t.lastIndexOf(' ')
  return cut > 0 ? { lead: t.slice(0, cut), accent: t.slice(cut + 1) } : { lead: t, accent: '' }
})

/* ---------- раскладка: три колонки ---------- */
type ColKey = 'l' | 'm' | 'r'
const COL_KEYS: ColKey[] = ['l', 'm', 'r']

/* Доля высоты колонки (flex-grow) по позиции в ней — первые карточки крупнее.
   В колонке l карточка одна и занимает всё место под заголовком */
const COL_GROW: Record<ColKey, number[]> = {
  l: [1],
  m: [1.15, 1, 0.85, 0.8, 0.7],
  r: [1.5, 1, 0.85, 0.75, 0.7],
}

/* Уровень карточки в вертикальной раскладке (планшет, телефон): крупные и
   компактные блоки чередуются, чтобы стопки не превращались в одинаковые
   строки. Высота уровня — токен --h-<уровень> */
type StackLevel = 'hero' | 'tall' | 'medium' | 'compact'

/* Уровень по позиции в колонке. При десяти услугах колонки заканчиваются
   почти на одном уровне */
const COL_STACK: Record<ColKey, StackLevel[]> = {
  l: ['hero'],
  m: ['tall', 'compact', 'tall', 'compact', 'medium'],
  r: ['medium', 'tall', 'medium', 'tall'],
}

/* Доля высоты между уровнями на планшете, где карточки делят свободную
   высоту строки (flex-grow): чередование сохраняется и там */
const STACK_GROW: Record<StackLevel, number> = {
  hero: 1,
  tall: 1.3,
  medium: 1,
  compact: 0.75,
}

interface Cell {
  svc: Service
  /** Номер услуги (порядок в CMS), с единицы */
  n: number
  src: string | null
  style: CSSProperties
}

const columns = computed(() => {
  const cols: Record<ColKey, Cell[]> = { l: [], m: [], r: [] }
  services.value.forEach((svc, i) => {
    const key: ColKey = i === 0 ? 'l' : i % 2 === 1 ? 'm' : 'r'
    const pos = cols[key].length
    const level = COL_STACK[key][Math.min(pos, COL_STACK[key].length - 1)] ?? 'medium'
    cols[key].push({
      svc,
      n: i + 1,
      src: imageUrl(populated(svc.cardImage)),
      style: {
        '--w': COL_GROW[key][Math.min(pos, COL_GROW[key].length - 1)] ?? 1,
        '--h': `var(--h-${level})`,
        '--sw': STACK_GROW[level],
        // Каскад появления — по номеру услуги
        '--i': i,
      },
    })
  })
  return cols
})

/* ---------- появление блока ---------- */
const sectionEl = ref<HTMLElement | null>(null)
/** Блок вошёл в экран (однократно) — фон, заголовок и карточки раскрываются */
const revealed = ref(false)
let io: IntersectionObserver | null = null

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || !('IntersectionObserver' in window)) {
    revealed.value = true
    return
  }
  io = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      revealed.value = true
      io?.disconnect()
    },
    // Срабатывание чуть раньше полного входа — каскад начинается, пока блок
    // ещё въезжает (тот же приём, что у reveal-системы в plugins/reveal.ts)
    { rootMargin: '0px 0px -6% 0px' },
  )
  if (sectionEl.value) io.observe(sectionEl.value)
})
onBeforeUnmount(() => {
  io?.disconnect()
})

/* ---------- шёлк: слои фона ---------- */
const SILK: SilkRibbon[] = [
  // Широкая вуаль из-за верхнего края вниз-влево, за заголовком
  {
    key: 'a',
    d: 'M 900 -160 C 880 120 540 210 370 310 S 80 440 -240 520',
    mid: [455, 260],
    normal: [0.51, 0.86],
    band: 140,
    halo: 250,
    ends: [900, -160, -240, 520],
    duration: 26,
    delay: 0.5,
    drift: [[-2.2, -1.6, 1.02], [2.4, 1.8, 1.06]],
  },
  // Лента справа: из-за правого верхнего угла вниз, к нижней середине
  {
    key: 'b',
    d: 'M 1660 -100 C 1500 250 1130 330 1090 560 S 1250 820 960 1010',
    mid: [1130, 330],
    normal: [0.985, 0.17],
    band: 115,
    halo: 190,
    ends: [1660, -100, 960, 1010],
    duration: 32,
    delay: 0.7,
    drift: [[2, 1.4, 1.05], [-2.4, -1.8, 1.01]],
  },
  // Нижняя волна — слева направо
  {
    key: 'c',
    d: 'M -200 770 C 300 700 520 950 900 830 S 1300 650 1680 770',
    mid: [700, 890],
    normal: [0.3, 0.953],
    band: 105,
    halo: 180,
    ends: [-200, 770, 1680, 770],
    duration: 34,
    delay: 0.9,
    drift: [[-1.8, 2, 1.03], [2.2, -1.6, 1]],
  },
  // Тонкий блик по диагонали
  {
    key: 'd',
    d: 'M 180 990 C 400 700 760 640 980 420 S 1300 120 1520 -70',
    mid: [870, 530],
    normal: [0.707, 0.707],
    band: 28,
    halo: 64,
    ends: [180, 990, 1520, -70],
    duration: 22,
    delay: 1.1,
    drift: [[1.6, -2.2, 1], [-1.6, 2.2, 1]],
  },
]
</script>

<template>
  <section
    ref="sectionEl"
    class="svc-full"
    :class="{
      'is-revealed': revealed,
      'svc-full--first-screen': firstScreen,
    }"
  >
    <!-- Фон: панорама гостиной «на сумерках». Тон и тень под заголовок —
         в ::after у .svc-bg; при появлении блока фото проявляется
         с наездом камеры -->
    <div class="svc-bg" aria-hidden="true">
      <img
        src="/images/services/bg-panorama.webp"
        alt=""
        class="svc-bg-img"
        loading="lazy"
        decoding="async"
      />
    </div>

    <!-- Шёлк: четыре ленты, каждая — отдельный слой со своей скоростью -->
    <SilkBackdrop class="svc-silk" :layers="SILK" />

    <div class="container-app svc-inner">
      <div class="svc-cards">
        <div
          v-for="key in COL_KEYS"
          :key="key"
          class="svc-col"
          :class="`svc-col--${key}`"
        >
          <!-- Заголовок главы — в две строки, последняя акцентная (шампань).
               Без надзаголовка: номер главы блок не выводит, но остаётся
               в подсчёте глав PageSections — номера следующих не сдвигаются -->
          <header v-if="key === 'l'" class="svc-head">
            <h2 class="svc-title">
              <span class="svc-title-lead">{{ titleParts.lead }}</span>
              <span v-if="titleParts.accent" class="svc-title-accent">{{ titleParts.accent }}</span>
            </h2>
          </header>

          <div
            v-for="cell in columns[key]"
            :key="cell.svc.id"
            class="svc-cell"
            :style="cell.style"
          >
            <NuxtLink
              :to="`/services/${cell.svc.slug}`"
              :aria-label="`Подробнее: ${cell.svc.title}`"
              class="svc-card"
              :class="{ 'svc-card--hero': cell.n === 1, 'svc-card--plain': !cell.src }"
            >
              <!-- Фото услуги: справа с растворяющимся краем; в узких
                   карточках — во всю карточку под затемнением. sizes — ширина
                   фото по диапазонам экрана, синтаксисом NuxtImg
                   («брейкпоинт:ширина», ключ — верхняя граница экрана;
                   числовые ключи 1023 и 1279 — потому что именованных
                   брейкпоинтов на этих границах нет): у большой карточки
                   фото шире до 1024px (вертикальная раскладка), у остальных
                   — до 1280px (там они уже 300px: фото во всю карточку).
                   CSS-запросы NuxtImg не разбирает -->
              <span class="svc-card-media">
                <NuxtImg
                  v-if="cell.src"
                  :src="cell.src"
                  alt=""
                  :sizes="cell.n === 1 ? 'xs:92vw sm:54vw 1023:54vw 3xl:21vw' : 'xs:46vw md:26vw 1279:27vw 3xl:17vw'"
                  format="webp,avif"
                  class="svc-card-img"
                  loading="lazy"
                />
              </span>

              <!-- Орб-стрелка — в правом нижнем углу карточки (позиционируется
                   от карточки, а не от этого блока); в наложении на телефоне —
                   в потоке под текстом, прижат вправо -->
              <span class="svc-card-body">
                <span class="svc-card-num" aria-hidden="true">{{ pad(cell.n) }}</span>
                <span class="svc-card-title">{{ cell.svc.title }}</span>
                <span v-if="cell.svc.tagline" class="svc-card-tagline">{{ cell.svc.tagline }}</span>
                <span class="svc-card-orb" aria-hidden="true">
                  <UIcon name="i-lucide-arrow-right" class="svc-card-orb-icon" />
                </span>
              </span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
 * «Чем мы можем помочь» v7 — стеклянный коллаж на фоне
 * панорамы: шёлк, большая карточка под заголовком, две
 * стопки на разных уровнях
 * ========================================================= */

/* Весь вьюпорт — как .section-full у соседних глав (отзывы, CTA). Поля
   сверху и снизу — не меньше 3vh (снизу — как у «Как мы работаем»): шапка
   сайта не липкая, и когда блок верхом стоит у края экрана (хеш-навигация,
   прокрутка на экран), нижний ряд карточек не липнет к нижнему краю.
   Фолбэки: vh → svh → dvh. Высота не жёсткая: если карточкам не хватает
   места (низкое окно), секция растёт */
.svc-full {
  /* Палитра блока: крем-текст на стекле, шампань — акцент заголовка и шёлка */
  --svc-cream: #fdfaf3;
  --svc-champagne: #e9cfa6;
  --svc-gap: clamp(12px, 1.5vw, 26px);
  /* Минимальная высота карточки в вертикальной раскладке телефона: растёт
     от ширины экрана и упирается в потолок (на планшете — другие значения) */
  --h-hero: clamp(20rem, 56vw, 24rem);
  --h-tall: clamp(16.5rem, 82vw, 20rem);
  --h-medium: clamp(13rem, 60vw, 16rem);
  --h-compact: clamp(9.5rem, 44vw, 11.5rem);

  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  padding-top: clamp(1.25rem, 3.5vh, 3rem);
  padding-bottom: clamp(1.25rem, 3vh, 2.5rem);
  overflow: hidden;
  background-color: var(--color-espresso);
  color: var(--svc-cream);
}

/* Первым на странице (firstScreen): шапка стоит над блоком в потоке, и
   экран минус шапка — как у HeroSection. Нижнее поле чуть больше: блок
   виден целиком уже при загрузке. Два класса — поле перебивает .svc-full
   из media-блоков ниже (там оно подобрано для главы на главной) */
.svc-full.svc-full--first-screen {
  padding-bottom: clamp(1.25rem, 3vh, 2.5rem);
  min-height: calc(100vh - var(--header-height, 76px));
  min-height: calc(100svh - var(--header-height, 76px));
  min-height: calc(100dvh - var(--header-height, 76px));
}

/* Зерно — фирменная «плёночная» текстура тёмных глав (та же, что у «Наших работ») */
.svc-full::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 5;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E");
  opacity: 0.05;
  pointer-events: none;
}

/* ---------- фон: панорама «на сумерках» ---------- */
.svc-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.svc-bg-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  /* Гостиная и окно с городом — в средней полосе кадра, потолок обрезаем */
  object-position: 50% 64%;
  /* «Сумерки»: гасим закат до глубокого янтаря, тёплый тон сохраняем */
  filter: brightness(0.5) saturate(1.12) contrast(1.08);
}

/* Тон: тёплая эспрессо-вуаль поверх и тень в левом верхнем углу — под заголовок */
.svc-bg::after {
  content: "";
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      ellipse 66% 62% at 0% 0%,
      rgba(24, 16, 10, 0.9) 0%,
      rgba(24, 16, 10, 0.62) 42%,
      rgba(24, 16, 10, 0) 100%
    ),
    linear-gradient(
      to bottom,
      rgba(24, 16, 10, 0.5) 0%,
      rgba(24, 16, 10, 0.18) 45%,
      rgba(24, 16, 10, 0.55) 100%
    ),
    linear-gradient(to right, rgba(24, 16, 10, 0.35) 0%, rgba(24, 16, 10, 0) 55%),
    rgba(24, 16, 10, 0.22);
}

/* Проявление фона: наезд камеры (scale 1.06 → 1) вместе с fade-in.
   Без JS (нет .has-js) фон виден сразу; при prefers-reduced-motion
   глобальное правило гасит длительность */
.has-js .svc-bg-img {
  opacity: 0;
  transform: scale(1.06);
}

.has-js .svc-full.is-revealed .svc-bg-img {
  opacity: 1;
  transform: none;
  transition:
    opacity 1.4s var(--ease-premium),
    transform 3.2s var(--ease-premium);
}

/* ---------- шёлк ---------- */
/* Рисунок и движение — в SilkBackdrop; здесь только место в порядке
   наложения: над фоном, под контентом */
.svc-silk {
  z-index: 1;
}

/* ---------- контент ---------- */
.svc-inner {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* Три колонки разной ширины: левая — заголовок и большая карточка */
.svc-cards {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 36fr 25fr 29fr;
  column-gap: var(--svc-gap);
}

.svc-col {
  display: flex;
  flex-direction: column;
  gap: var(--svc-gap);
  min-width: 0;
  min-height: 0;
}

/* Уровни колонок: левая короче остальных, правая — опущена и самая длинная */
.svc-col--l {
  padding-bottom: clamp(0px, 5vh, 60px);
}

.svc-col--m {
  padding-bottom: clamp(0px, 2.5vh, 30px);
}

.svc-col--r {
  padding-top: clamp(12px, 5vh, 64px);
}

/* Ячейка — только раскладка (доля высоты, минимум); всё видимое и всё
   движение — на карточке (см. комментарий в шапке компонента).
   Ячейка же — контейнер запросов для карточки: её размер задаёт раскладка,
   а не содержимое, и карточка подстраивает анатомию под фактическую
   высоту (сама на себя container query не действует — только с предка) */
.svc-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: var(--w, 1) 1 0;
  min-height: 5.5rem;
  container-type: size;
  container-name: svc-card;
}

.svc-col--l .svc-cell {
  flex: 1 1 0;
  /* Потолок большой карточки подобран под окно 600px высотой: колонка
     («заголовок + карточка») укладывается в контентную зону, и блок
     не выходит за экран */
  min-height: 12rem;
}

/* Наведённая (или в фокусе) карточка перекрывает соседей по колонке */
.svc-cell:has(> .svc-card:hover),
.svc-cell:has(> .svc-card:focus-visible) {
  z-index: 2;
}

/* ---------- заголовок главы ---------- */
.svc-head {
  flex: none;
  padding-bottom: clamp(1.5rem, 5vh, 3.5rem);
}

/* Заголовок — первый элемент блока: без верхнего отступа, его верх на
   одной линии с верхом карточек соседней колонки */
.svc-title {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 500;
  font-size: clamp(2.75rem, 5vw, 6.5rem);
  line-height: 1.02;
  letter-spacing: -0.025em;
  font-variant: small-caps;
  color: var(--svc-cream);
}

.svc-title-lead {
  display: block;
}

/* Акцентная строка: капс, разряжённая, на ступень светлее первой — шампань */
.svc-title-accent {
  display: block;
  margin-top: 0.04em;
  font-weight: 400;
  font-size: 0.9em;
  line-height: 1.12;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--svc-champagne);
}

/* Десктоп: заголовок набран как «Как мы работаем» (общий .sec-title
   в main.css) — тот же кегль, толщина, трекинг и интерлиньяж. Обе строки
   главы — одним весом; акцентная строка остаётся капсом с разрядкой */
@media (min-width: 1024px) {
  .svc-title {
    font-size: clamp(2.5rem, 5.5vw, 7rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.04;
  }

  .svc-title-accent {
    font-weight: 800;
  }
}

/* ---------- карточка ---------- */
.svc-card {
  /* Поля, номер, орб и скругления масштабируются от ширины экрана */
  --pad: clamp(1.125rem, 1.5vw, 1.75rem);
  /* Номер — крупный лёгкий индекс: мельче названия, заметно крупнее текста */
  --num: clamp(1.125rem, 1.2vw, 1.625rem);
  --orb: clamp(2.75rem, 3vw, 3.25rem);
  --r: clamp(14px, 1.4vw, 24px);
  --r-accent: clamp(40px, 4.6vw, 84px);

  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  isolation: isolate;
  /* «Лист»: один угол сильно скруглён — какой, задают колонки ниже */
  border-radius: var(--r-tl, var(--r)) var(--r-tr, var(--r)) var(--r-br, var(--r)) var(--r-bl, var(--r));
  /* Стекло: блик по диагонали + тёплый тёмный тон. Тон — градиентом: у левого
     края, под текстом, он как был, а к фото тает — вместо плоской тёмной
     зоны с краем у фото. Фон за карточкой размыт (backdrop-filter):
     размытие небольшое, а контраст фона за стеклом сжат — блики панорамы
     не просвечивают размазанными полосами, стекло ровное */
  background:
    linear-gradient(
      135deg,
      rgba(255, 250, 240, 0.16) 0%,
      rgba(255, 250, 240, 0.05) 42%,
      rgba(22, 17, 12, 0.04) 100%
    ),
    linear-gradient(
      to right,
      rgba(30, 23, 17, 0.46) 0%,
      rgba(30, 23, 17, 0.36) 38%,
      rgba(30, 23, 17, 0.16) 62%,
      rgba(30, 23, 17, 0.04) 100%
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 250, 240, 0.26),
    inset 0 0 0 1px rgba(255, 250, 240, 0.1),
    0 18px 44px rgba(10, 7, 5, 0.3);
  -webkit-backdrop-filter: blur(10px) saturate(1.2) contrast(0.55);
  backdrop-filter: blur(10px) saturate(1.2) contrast(0.55);
  color: var(--svc-cream);
  text-decoration: none;
  transition:
    transform 0.8s var(--ease-premium),
    opacity 0.8s var(--ease-premium),
    box-shadow 0.8s var(--ease-premium);
}

/* Кольцо фокуса — внутри стекла: глобальное эспрессо на тёмном не видно */
.svc-card:focus-visible {
  outline: 2px solid var(--svc-cream);
  outline-offset: -6px;
}

/* «Листовый» угол: у левой и средней колонки — правый верхний,
   у правой — левый верхний */
.svc-col--l .svc-card,
.svc-col--m .svc-card {
  --r-tr: var(--r-accent);
}

.svc-col--r .svc-card {
  --r-tl: var(--r-accent);
}

/* Большая карточка: крупнее поля, номер, заголовок и орб */
.svc-card--hero {
  --pad: clamp(1.5rem, 2.2vw, 2.75rem);
  --num: clamp(1.375rem, 1.6vw, 2rem);
  --orb: clamp(3rem, 3.4vw, 3.75rem);
}

/* Без фото стекло плотнее — текст читается на любом фоне */
.svc-card--plain {
  background-color: rgba(30, 23, 17, 0.78);
}

.svc-card--plain .svc-card-media {
  display: none;
}

/* ---------- фото ---------- */
/* Справа, с растворяющимся левым краем — переходит в стекло. Край тает
   длинной S-кривой на 70% ширины фото: начинается и заканчивается без
   видимой границы (линейная маска давала заметный край у фото) */
.svc-card-media {
  --edge: linear-gradient(
    to right,
    transparent 0%,
    rgba(0, 0, 0, 0.04) 12%,
    rgba(0, 0, 0, 0.2) 28%,
    rgba(0, 0, 0, 0.48) 44%,
    rgba(0, 0, 0, 0.8) 58%,
    #000 70%
  );

  position: absolute;
  inset: 0 0 0 auto;
  width: 62%;
  -webkit-mask-image: var(--edge);
  mask-image: var(--edge);
}

.svc-card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1.4s var(--ease-premium);
}

/* ---------- текст ---------- */
/* Сам не позиционируется (z-index работает и так — блок flex-пункт
   карточки); орб внутри позиционируется от карточки — см. у орба */
.svc-card-body {
  z-index: 1;
  flex: 1 1 auto;
  min-height: 0;
  /* Строки: номер, название, tagline, остаток */
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto auto minmax(0, 1fr);
  justify-items: start;
  /* Текст — в левой части: фото справа начинается с 38% ширины, но его
     левый край (до ~81% ширины карточки) растворён, так что текст может
     заходить на него */
  width: 66%;
  padding: var(--pad);
  overflow: hidden;
}

.svc-card-num {
  grid-row: 1;
  font-size: var(--num);
  font-weight: 300;
  line-height: 1;
  /* Разрядка «индекса»: в em, но умеренная — на крупном кегле цифры
     номера не должны разрываться на две отдельные */
  letter-spacing: 0.12em;
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

.svc-card-title {
  grid-row: 2;
  margin-top: 0.9rem;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(1.125rem, 1.3vw, 1.625rem);
  line-height: 1.14;
  letter-spacing: -0.015em;
  overflow-wrap: break-word;
  text-shadow: 0 1px 14px rgba(12, 9, 6, 0.45);
}

.svc-card--hero .svc-card-title {
  font-size: clamp(1.625rem, 2.2vw, 2.75rem);
}

.svc-card-tagline {
  grid-row: 3;
  margin-top: 0.6rem;
  font-size: 0.9375rem;
  line-height: 1.4;
  color: rgba(253, 250, 243, 0.74);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* ---------- орб-стрелка ---------- */
/* Правый нижний угол карточки. Отсчитывается от карточки, а не от
   текстового блока (шире 66% ширины текст не заходит — орб стоит на фото);
   и не обрезается его overflow: содержащий блок орба — карточка */
.svc-card-orb {
  position: absolute;
  right: var(--pad);
  bottom: var(--pad);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--orb);
  height: var(--orb);
  /* Стеклянная подложка: орб стоит на фото и должен читаться на любом его
     фоне — плотность подобрана так, чтобы стрела держала контраст 3:1 даже
     на белом участке снимка */
  background-color: rgba(22, 17, 12, 0.5);
  border: 1px solid rgba(253, 250, 243, 0.5);
  border-radius: 50%;
  color: var(--svc-cream);
  transition:
    background-color var(--duration-base) var(--ease-premium),
    border-color var(--duration-base) var(--ease-premium),
    color var(--duration-base) var(--ease-premium);
}

.svc-card-orb-icon {
  width: 42%;
  height: 42%;
}

.svc-card:hover .svc-card-orb,
.svc-card:focus-visible .svc-card-orb {
  background-color: var(--svc-cream);
  border-color: var(--svc-cream);
  color: var(--color-espresso);
}

/* ---------- появление: каскад «из глубины» ---------- */
/* До входа блока в экран заголовок и карточки скрыты (только при JS —
   без него всё видно сразу). После — animation: карточка выезжает снизу,
   мельче (дальше от зрителя), и осядает на месте; задержка — по номеру
   услуги. Заполнение только backwards: после анимации свойства
   возвращаются к базовым (это те же значения), и transform свободен
   для наведения */
.has-js .svc-full:not(.is-revealed) :is(.svc-head, .svc-card) {
  opacity: 0;
}

.has-js .svc-full.is-revealed :is(.svc-head, .svc-card) {
  animation: svc-depth-in 1.2s var(--ease-premium) backwards;
  animation-delay: calc(var(--i, 0) * 110ms);
}

@keyframes svc-depth-in {
  from {
    opacity: 0;
    transform: translate3d(0, 46px, 0) scale(0.94);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ---------- наведение: глубина ---------- */
/* Наведённая карточка увеличивается, остальные отступают — мельче и
   прозрачнее; фото в карточке плавно приближается. Только на устройствах
   с мышью и без reduced-motion; фокус с клавиатуры даёт тот же подъём */
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .svc-cards:has(.svc-card:hover) .svc-card:not(:hover) {
    transform: scale(0.968);
    opacity: 0.62;
  }

  .svc-cards:has(.svc-card:hover) .svc-card:hover {
    transform: scale(1.035);
    box-shadow:
      inset 0 1px 0 rgba(255, 250, 240, 0.34),
      inset 0 0 0 1px rgba(255, 250, 240, 0.16),
      0 30px 70px rgba(10, 7, 5, 0.44);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .svc-card:focus-visible {
    transform: scale(1.035);
  }

  .svc-card:hover .svc-card-img,
  .svc-card:focus-visible .svc-card-img {
    transform: scale(1.09);
  }
}

/* ---------- анатомия карточки: подстраивается под её размер ---------- */
/* По высоте: ≥ 280px — полная; 200–279 — компактная (с tagline); 150–199 —
   узкая (номер и название); < 150 — полоса (та же пара, плотнее).
   По ширине: < 300px — наложение (карточки телефона) */

/* Компактная: мельче поля, номер, текст, орб и «листовый» угол */
@container svc-card (max-height: 279px) {
  .svc-card {
    --pad: clamp(1rem, 1.3vw, 1.5rem);
    --num: clamp(1rem, 1.05vw, 1.375rem);
    --orb: clamp(2.125rem, 2.4vw, 2.625rem);
    --r-accent: clamp(2.75rem, 3.4vw, 4rem);
  }

  .svc-card-title {
    margin-top: 0.6rem;
    font-size: clamp(1.0625rem, 1.2vw, 1.375rem);
  }

  .svc-card--hero .svc-card-title {
    font-size: clamp(1.375rem, 1.9vw, 2rem);
  }

  .svc-card-tagline {
    margin-top: 0.45rem;
    font-size: 0.875rem;
  }
}

/* Ниже 200px полного набору не хватает места: текстовый блок — номер и
   название (без tagline), по центру высоты; орб — в углу карточки */
@container svc-card (max-height: 199px) {
  .svc-card {
    --num: clamp(0.9375rem, 0.95vw, 1.1875rem);
    --orb: 2rem;
    --r-accent: 2.25rem;
  }

  .svc-card-tagline {
    display: none;
  }

  /* Две строки вместо четырёх: остаток не забирает свободную высоту, и
     пара встаёт по центру */
  .svc-card-body {
    grid-template-rows: auto auto;
    align-content: center;
    row-gap: 0.5rem;
  }

  .svc-card-title {
    margin-top: 0;
    font-size: clamp(1rem, 1.15vw, 1.25rem);
  }

  .svc-card--hero .svc-card-title {
    font-size: clamp(1.375rem, 1.9vw, 2rem);
  }
}

/* Полоса (ниже 150px — плотный коллаж на невысоких экранах): та же сетка,
   только плотнее; фото уже — длинным названиям нужно место */
@container svc-card (max-height: 149px) {
  .svc-card {
    --pad: clamp(0.875rem, 1.1vw, 1.25rem);
  }

  .svc-card-body {
    row-gap: 0.375rem;
  }

  .svc-card-title {
    font-size: clamp(1rem, 1.1vw, 1.25rem);
  }

  .svc-card-media {
    width: 40%;
  }
}

/* Наложение (уже 300px — карточки телефона): фото во всю карточку,
   текст поверх нижнего затемнения, номер — сверху слева. Орб — под текстом
   прижат вправо, в потоке: в самом углу ему мешает текст, а сузить текст
   на ширину орба нельзя. Идёт после правил по высоте и перебивает
   раскладку текстового блока */
@container svc-card (max-width: 299px) {
  .svc-card {
    --r-accent: clamp(2.25rem, 15vw, 5.25rem);
    --num: clamp(1.0625rem, 4.4vw, 1.375rem);
  }

  .svc-card-media {
    width: 100%;
    -webkit-mask-image: none;
    mask-image: none;
  }

  /* Затемнение снизу — под текст, сверху — под номер */
  .svc-card-media::after {
    content: "";
    position: absolute;
    inset: 0;
    background:
      linear-gradient(
        to top,
        rgba(18, 13, 9, 0.9) 0%,
        rgba(18, 13, 9, 0.62) 40%,
        rgba(18, 13, 9, 0) 76%
      ),
      linear-gradient(to bottom, rgba(18, 13, 9, 0.62) 0%, rgba(18, 13, 9, 0) 36%);
  }

  .svc-card-body {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    width: 100%;
    padding-bottom: var(--pad);
  }

  /* Номер стоит на фото: непрозрачный и с тенью — на светлых снимках (белый
     чертёж, светлое стекло) верхнее затемнение к нему уже ослабевает.
     Отступ от верхнего левого угла — не меньше поля, но «листовый» угол
     (правая колонка) срезает область глубже поля: там номер отодвинут
     за дугу (коэффициент — точка на диагонали в ~10px от дуги) */
  .svc-card-num {
    --inset: max(var(--pad), calc(var(--r-tl, 0px) * 0.3 + 0.4rem));
    position: absolute;
    top: var(--inset);
    left: var(--inset);
    opacity: 1;
    text-shadow:
      0 1px 2px rgba(12, 9, 6, 0.55),
      0 2px 16px rgba(12, 9, 6, 0.7);
  }

  /* Орб — последний пункт колонки, у правого края: тот же угол, что
     на широких карточках, но в потоке (см. комментарий к наложению) */
  .svc-card-orb {
    position: static;
    align-self: flex-end;
    margin-top: 0.5rem;
    --orb: clamp(2.125rem, 12vw, 2.5rem);
    width: var(--orb);
    height: var(--orb);
  }

  .svc-card-title {
    margin-top: 0;
    font-size: 1rem;
  }

  .svc-card--hero .svc-card-title {
    font-size: clamp(1.375rem, 5.5vw, 2rem);
  }
}

/* Узкая и невысокая: текст мельче, чтобы длинные названия укладывались */
@container svc-card (max-width: 299px) and (max-height: 279px) {
  .svc-card-title {
    font-size: 0.9375rem;
  }
}

/* Самые узкие карточки (телефон до ~360px): tagline не помещается в две
   строки — прячем, чтобы не обрезать многоточием */
@container svc-card (max-width: 159px) {
  .svc-card-tagline {
    display: none;
  }
}

/* ---------- вертикальная раскладка (до 1024px) ---------- */
/* Заголовок и большая карточка — во всю ширину, ниже колонки m и r рядом,
   правая со сдвигом вниз. Высоты карточек — из COL_STACK: чередование
   крупных и компактных блоков */
@media (max-width: 1023px) {
  /* Крупные карточки выше экрана, блок прокручивается — поле снизу как у
     прокручиваемых секций (на планшете вертикально блок помещается, и
     поле снова небольшое — правило ниже) */
  .svc-full {
    padding-bottom: clamp(1.25rem, 3vh, 2.5rem);
  }

  .svc-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .svc-col--l {
    grid-column: 1 / -1;
  }

  .svc-col--l,
  .svc-col--m {
    padding-bottom: 0;
  }

  .svc-col--r {
    padding-top: clamp(2rem, 9vw, 4rem);
  }

  .svc-cell {
    flex: none;
    min-height: var(--h, var(--h-medium));
  }

  /* Правило с двумя классами — иначе десктопный минимум большой карточки
     (12rem) перебивает её высоту в этой раскладке */
  .svc-col--l .svc-cell {
    min-height: var(--h-hero);
  }

  .svc-title {
    font-size: clamp(2.5rem, 11.5vw, 5rem);
  }
}

/* Планшет вертикально (768–1023px при высоте от 960px): блок умещается
   в экран целиком, как трёхколоночная композиция. Большая карточка — от
   высоты экрана, а высоту строк карточки делят по доле уровня
   (STACK_GROW): строки сетки растягиваются на свободное место, и карточки
   добирают его без пустоты под стопками. Пол — ниже, чем на телефоне:
   карточки не сплющиваются в полосы. 960px — высота, на которой минимум
   композиции (заголовок, большая карточка и пять карточек двумя строками)
   укладывается в экран; это ниже, чем видимая высота iPad с открытой
   панелью браузера (около 974px). На невысоком экране (планшет
   горизонтально, низкое окно) места нет даже по минимуму — там остаются
   крупные карточки телефона, и секция растёт вместе с ними */
@media (min-width: 768px) and (max-width: 1023px) and (min-height: 960px) {
  .svc-full {
    --h-hero: clamp(12rem, 21dvh, 24rem);
    --h-tall: 9.5rem;
    --h-medium: 7.5rem;
    --h-compact: 6rem;
    /* Блок помещается — поле снизу как у трёх колонок */
    padding-bottom: clamp(1.25rem, 3vh, 2.5rem);
  }

  /* Отступ под заголовком и сдвиг правой колонки — от высоты экрана */
  .svc-head {
    padding-bottom: clamp(1rem, 4dvh, 3rem);
  }

  .svc-col--r {
    padding-top: 4dvh;
  }

  .svc-cell {
    flex: var(--sw, 1) 1 0;
  }
}

@media (max-width: 767px) {
  /* Отступы по краям минимальные: карточки занимают всю контентную зону */
  .svc-inner {
    --container-pad: 12px;
  }

  .svc-full {
    --svc-gap: 12px;
  }
}
</style>
