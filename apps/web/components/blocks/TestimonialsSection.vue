<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Media } from '#shared/types/payload'

/**
 * TestimonialsSection — «Отзывы»: один крупный слайд с цитатой клиента
 * (редизайн по мотивам блока «What our client saying» на
 * primedecor.framer.website).
 *
 * Глава — по высоте контента, а не на весь экран: карточка невысокая, и
 * сверху и снизу неё оставались бы широкие пустые полосы. Сверху —
 * заголовок главы по центру. Под ним — слайд, ниже стрелки и счётчик,
 * между ними один отступ. Надзаголовок из CMS (поле eyebrow блока) не
 * выводится.
 *
 * Слайд: слева звёзды, цитата и автор на тауп-панели, справа — фото
 * (портрет клиента или проект) — как на референсе, от планшета (768px).
 * Без фото справа — тёмный эспрессо с призрачной кавычкой. На телефоне
 * фото становится миниатюрой у имени, а без фото там инициалы.
 *
 * Слайды меняются сами раз в 6 секунд (как на референсе) и стрелками.
 * Автопрокрутка стоит, пока блок вне экрана, на него наведён курсор или
 * фокус с клавиатуры. При prefers-reduced-motion слайды не меняются сами
 * никогда.
 *
 * Без JS (нет .has-js) остаётся первый слайд: стрелки показываются
 * только с JS.
 * Данные из CMS (props.items); без отзывов блока нет.
 */

interface TestimonialData {
  quote?: string | null
  author?: string | null
  role?: string | null
  photo?: number | Media | null
  rating?: number | null
  id?: string | null
}

/** Слайд: поля CMS после чтения и проверки */
interface Testimonial {
  key: string
  quote: string
  author: string
  role: string
  photo: Media | null
  /** Звёзд под цитатой: от 0 до 5 */
  rating: number
  /** Инициалы — вместо фото на телефоне */
  initials: string
}

const props = defineProps<{
  title?: string
  items?: TestimonialData[] | null
  // Игнорируем технические props от PageSections
  id?: string
  blockType?: string
}>()

// inheritAttrs: false — PageSections передаёт блок целиком; поля CMS,
// не объявленные пропсами, не должны попадать атрибутами в DOM
defineOptions({ inheritAttrs: false })

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
const pad = (n: number) => String(n).padStart(2, '0')

const titleText = computed(() => (props.title ?? '').trim() || 'Что говорят клиенты')
const headingId = useId()

/* ---------- отзывы ---------- */
/* Первые буквы первых двух слов имени: короткие связки («и», «у») не считаются */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(w => w.length > 1)
    .slice(0, 2)
    .map(w => Array.from(w)[0]?.toUpperCase() ?? '')
    .join('')

const slides = computed<Testimonial[]>(() =>
  (Array.isArray(props.items) ? props.items : [])
    .map((t, i) => {
      const author = (t.author ?? '').trim()
      return {
        key: t.id || `${i}`,
        quote: (t.quote ?? '').trim(),
        author,
        role: (t.role ?? '').trim(),
        photo: populated(t.photo ?? null),
        rating: Math.min(5, Math.max(0, Math.round(Number(t.rating ?? 5)))),
        initials: initialsOf(author),
      }
    })
    .filter(t => t.quote && t.author),
)

const photoUrl = (photo: Media | null) =>
  photo?.url ? (photo.url.startsWith('http') ? photo.url : `${payloadBase}${photo.url}`) : ''

/* ---------- карусель ---------- */
/** Доступ к API карусели. UCarousel (Nuxt UI 4.9) отдаёт наружу только
 *  emblaRef и emblaApi; типы самого embla в web-приложение не подняты,
 *  поэтому описаны только методы, которые здесь используются */
interface AutoplayApi {
  play: () => void
  stop: () => void
  /** Отсчёт заново — если автопрокрутка идёт */
  reset: () => void
}
interface CarouselApi {
  scrollTo: (index: number) => void
  scrollPrev: () => void
  scrollNext: () => void
  on: (event: string, cb: () => void) => void
  off: (event: string, cb: () => void) => void
  plugins: () => { autoplay?: AutoplayApi }
}
const carousel = ref<{ emblaApi?: CarouselApi } | null>(null)
const autoplayOf = () => carousel.value?.emblaApi?.plugins?.()?.autoplay

const total = computed(() => slides.value.length)
/* Карусель кольцевая (loop): за последним отзывом идёт первый */
const isCarousel = computed(() => total.value > 1)

/* Индекс текущего слайда — от карусели (событие select): счётчик и наезд
   фото следуют за ним при любом способе листания. Выборка может стать
   короче уже выбранного слайда — показываем первый */
const current = ref(0)
const liveIndex = computed(() => Math.min(current.value, total.value - 1))

function onSelect(index: number) {
  current.value = index
}

/* Reduced motion: смена слайдов — без анимации. Узнаём на клиенте: до
   монтирования значение одинаковое на сервере и на клиенте, разметка
   первого рендера совпадает */
const reducedMotion = ref(false)

/* ---------- автопрокрутка ---------- */
/* Пауза между сменами слайдов — 6 с, как на референсе; отсчёт начинается
   вместе с движением слайда. Плагин UCarousel подключает асинхронно, и он
   сам умеет останавливаться при наведении и фокусе — здесь всё выключено:
   когда ехать, а когда стоять, решает sync() */
const AUTOPLAY_DELAY = 6000
const autoplay = {
  delay: AUTOPLAY_DELAY,
  playOnInit: false,
  stopOnInteraction: false,
  stopOnMouseEnter: false,
  stopOnFocusIn: false,
}

/* Ехать может, только если reduced motion выключен — известно на клиенте */
const canPlay = ref(false)
const inView = ref(false)
const hovered = ref(false)
const focused = ref(false)
/** Фактическое состояние плагина: пока слайды едут сами, живая область
 *  молчит — иначе скринридер зачитывал бы каждый новый отзыв */
const playing = ref(false)

const shouldPlay = computed(
  () => canPlay.value && inView.value && !hovered.value && !focused.value,
)

function sync() {
  const plugin = autoplayOf()
  if (!plugin) return
  if (shouldPlay.value) plugin.play()
  else plugin.stop()
}
watch(shouldPlay, sync)

function onAutoplayPlay() {
  playing.value = true
}
function onAutoplayStop() {
  playing.value = false
}
/* Перетаскивание: пока кнопка мыши нажата, текст в карточке не выделяется —
   иначе движение с нажатой кнопкой выделяло бы цитату */
const dragging = ref(false)

function onPointerDown() {
  dragging.value = true
}
/* После перетаскивания плагин запускает отсчёт сам. Сверяемся с shouldPlay
   в следующей задаче — после его обработчиков pointerUp */
function onPointerUp() {
  dragging.value = false
  setTimeout(sync, 0)
}

/* Стрелки: следующий отзыв подъедет не раньше чем через 6 секунд —
   отсчёт начинается заново */
function next() {
  carousel.value?.emblaApi?.scrollNext()
  autoplayOf()?.reset()
}
function prev() {
  carousel.value?.emblaApi?.scrollPrev()
  autoplayOf()?.reset()
}

/* Наведение останавливает автопрокрутку только для мыши: на касание
   «уход» указателя не приходит, и автопрокрутка осталась бы остановленной */
function onPointerEnter(e: PointerEvent) {
  if (e.pointerType === 'mouse') hovered.value = true
}
function onPointerLeave() {
  hovered.value = false
}
/* Фокус с клавиатуры останавливает автопрокрутку; клик мышью по кнопке
   фокус не считает — иначе после щелчка по стрелке автопрокрутка
   стояла бы, пока кнопка в фокусе */
function onFocusIn(e: FocusEvent) {
  if (e.target instanceof HTMLElement && e.target.matches(':focus-visible')) {
    focused.value = true
  }
}
function onFocusOut(e: FocusEvent) {
  const root = e.currentTarget
  const target = e.relatedTarget
  if (root instanceof Node && target instanceof Node && root.contains(target)) return
  focused.value = false
}

/* ---------- загрузка фото ---------- */
/* lazy здесь ненадёжен: фото дальних слайдов лежат за краем окна карусели,
   и браузер держит их непогруженными, пока они не въедут в кадр. Поэтому все
   фото грузятся заранее, как только блок подходит к экрану */
const preload = ref(false)
let preloadObserver: IntersectionObserver | null = null
let viewObserver: IntersectionObserver | null = null
let disposed = false

const sectionEl = ref<HTMLElement | null>(null)

/* Слайды вплотную и точно по краям карточки: UI kit кладёт на слайд ps-4 и
   компенсирует его отрицательным полем контейнера — это его зазор между
   слайдами, здесь он не нужен */
const carouselUi = {
  root: 'w-full',
  viewport: 'w-full overflow-hidden',
  container: 'flex items-stretch ms-0',
  item: 'flex min-w-0 shrink-0 grow-0 basis-full ps-0',
}

onMounted(async () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  reducedMotion.value = reduced
  canPlay.value = !reduced && isCarousel.value

  await nextTick()
  if (disposed) return

  const api = carousel.value?.emblaApi
  if (api) {
    api.on('autoplay:play', onAutoplayPlay)
    api.on('autoplay:stop', onAutoplayStop)
    /* Плагин автопрокрутки появляется позже остальной карусели — после её
       перезагрузки (reInit). Тогда sync() и запускает отсчёт */
    api.on('reInit', sync)
    api.on('pointerDown', onPointerDown)
    api.on('pointerUp', onPointerUp)
  }
  sync()

  if (!('IntersectionObserver' in window) || !sectionEl.value) {
    inView.value = true
    return
  }

  // Автопрокрутка идёт, только пока блок в экране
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
    { rootMargin: '600px' },
  )
  preloadObserver.observe(sectionEl.value)
})

onBeforeUnmount(() => {
  disposed = true
  const api = carousel.value?.emblaApi
  if (api) {
    api.off('autoplay:play', onAutoplayPlay)
    api.off('autoplay:stop', onAutoplayStop)
    api.off('reInit', sync)
    api.off('pointerDown', onPointerDown)
    api.off('pointerUp', onPointerUp)
  }
  viewObserver?.disconnect()
  preloadObserver?.disconnect()
})
</script>

<template>
  <section
    ref="sectionEl"
    class="reviews"
    :aria-labelledby="headingId"
  >
    <!-- Шапка главы: заголовок по центру -->
    <div class="container-app reviews-top">
      <h2
        :id="headingId"
        class="reviews-title"
        data-reveal
      >
        {{ titleText }}
      </h2>
    </div>

    <div
      v-if="total"
      class="container-app reviews-live"
      data-reveal="fade"
      style="--reveal-delay: 200ms"
    >
      <!-- Карточка и стрелки: наведение и фокус внутри останавливают
           автопрокрутку. Поля вокруг карточки в зону не входят -->
      <div
        class="reviews-hub"
        @pointerenter="onPointerEnter"
        @pointerleave="onPointerLeave"
        @focusin="onFocusIn"
        @focusout="onFocusOut"
      >
        <!-- Слайд: карусель с кольцевым листанием -->
        <div
          class="reviews-frame"
          :class="{ 'is-dragging': dragging }"
        >
          <UCarousel
            ref="carousel"
            v-slot="{ item, index }"
            :items="slides"
            align="start"
            :loop="isCarousel"
            :autoplay="isCarousel ? autoplay : false"
            :duration="reducedMotion ? 0 : undefined"
            aria-label="Отзывы клиентов"
            :ui="carouselUi"
            @select="onSelect"
          >
            <article
              class="card"
              :class="{ 'is-active': index === liveIndex }"
            >
              <div class="card-body">
                <div class="card-lead">
                  <!-- Звёзды — оценка одной картинкой -->
                  <div
                    v-if="item.rating > 0"
                    class="card-stars"
                    role="img"
                    :aria-label="`Оценка ${item.rating} из 5`"
                  >
                    <UIcon
                      v-for="star in item.rating"
                      :key="star"
                      name="i-lucide-star"
                      class="card-star"
                    />
                  </div>
                  <blockquote class="card-quote">
                    <p>{{ item.quote }}</p>
                  </blockquote>
                </div>

                <footer class="card-author">
                  <!-- Миниатюра — телефон; без фото инициалы -->
                  <span
                    class="card-thumb"
                    aria-hidden="true"
                  >
                    <NuxtImg
                      v-if="photoUrl(item.photo)"
                      :src="photoUrl(item.photo)"
                      alt=""
                      sizes="64px"
                      format="webp"
                      :loading="index === 0 || preload ? 'eager' : 'lazy'"
                      decoding="async"
                    />
                    <template v-else>{{ item.initials }}</template>
                  </span>
                  <div class="card-who">
                    <cite class="card-name">{{ item.author }}</cite>
                    <p
                      v-if="item.role"
                      class="card-role"
                    >
                      {{ item.role }}
                    </p>
                  </div>
                </footer>
              </div>

              <!-- Фото — от планшета, во всю правую колонку карточки. alt пустой:
                 фото лишь иллюстрирует отзыв, всё сказано в цитате и подписи -->
              <div
                class="card-media"
                aria-hidden="true"
              >
                <NuxtImg
                  v-if="photoUrl(item.photo)"
                  :src="photoUrl(item.photo)"
                  alt=""
                  sizes="md:432px"
                  format="webp"
                  :loading="index === 0 || preload ? 'eager' : 'lazy'"
                  decoding="async"
                  class="card-photo"
                />
                <div
                  v-else
                  class="card-blank"
                />
              </div>
            </article>
          </UCarousel>
        </div>

        <!-- Стрелки и счётчик: по центру под слайдом -->
        <div
          v-if="isCarousel"
          class="reviews-foot"
        >
          <button
            type="button"
            class="reviews-btn"
            aria-label="Предыдущий отзыв"
            @click="prev"
          >
            <UIcon name="i-lucide-arrow-left" class="h-4.5 w-4.5" />
          </button>
          <p
            class="reviews-count"
            aria-hidden="true"
          >
            {{ pad(liveIndex + 1) }} <span>/</span> {{ pad(total) }}
          </p>
          <button
            type="button"
            class="reviews-btn"
            aria-label="Следующий отзыв"
            @click="next"
          >
            <UIcon name="i-lucide-arrow-right" class="h-4.5 w-4.5" />
          </button>
        </div>

        <!-- Скринридеру — каким отзывом остановились; при движении молчит -->
        <p
          class="sr-only"
          :aria-live="playing ? 'off' : 'polite'"
        >
          Отзыв {{ liveIndex + 1 }} из {{ total }}
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
 * Глава по высоте контента: шапка, слайд и стрелки — с одним
 * отступом между ними. Блок не тянется на экран: карточка
 * невысокая, и на весь экран главы её окружали бы пустые полосы
 * ========================================================= */
.reviews {
  --r: clamp(16px, 1.6vw, 28px);
  /* Отступ шапка → слайд → стрелки */
  --gap: clamp(1.25rem, 2.5vw, 2rem);

  position: relative;
  /* Отступы — как у соседних глав: шапка сайта не липкая, и при прокрутке
     к началу блока ничего не липнет к краям экрана. Десктоп — ниже, крупнее */
  padding-top: clamp(0.5rem, 1.2vh, 1rem);
  padding-bottom: clamp(0.75rem, 1.6vh, 1.25rem);
  background-color: var(--color-canvas);
  font-family: var(--font-display);
}
/* Десктоп: поля сверху и снизу — не меньше 120px (как у «О нас»); на очень
   высоком экране растут вместе с ним */
@media (min-width: 1024px) {
  .reviews {
    padding-top: max(7.5rem, 8vh);
    padding-bottom: max(7.5rem, 8vh);
  }
}
@media (max-width: 767px) {
  /* Поля по краям минимальные — как у соседних глав */
  .reviews {
    --container-pad: 12px;
  }
}

/* ---------- шапка главы ---------- */
/* Заголовок — по центру */
.reviews-top {
  position: relative;
  z-index: 40;
  margin-bottom: var(--gap);
  text-align: center;
}

/* Название лишь обозначает раздел — некрупное, в одну-две строки */
.reviews-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1.04;
  text-wrap: balance;
  color: var(--color-ink);
}
/* Десктоп: название набрано как «Как мы работаем» (общий .sec-title
   в main.css) — тот же кегль, толщина, трекинг и интерлиньяж */
@media (min-width: 1024px) {
  .reviews-title {
    font-size: clamp(2.5rem, 5.5vw, 7rem);
    font-weight: 800;
    letter-spacing: -0.03em;
  }
}

/* ---------- слайд и стрелки ---------- */
.reviews-live {
  position: relative;
  z-index: 10;
}

/* Карточка и стрелки — по центру блока, одной колонкой не шире карточки.
   Ширина карточки — от ширины экрана (на 1440 это ~890 px, как в референсе) */
.reviews-hub {
  width: 100%;
  max-width: clamp(36rem, 62vw, 72rem);
  margin-inline: auto;
}
/* Планшет (768–1023px): карточка во всю ширину контейнера — иначе колонка
   фото сжимается в узкую полосу */
@media (min-width: 768px) and (max-width: 1023px) {
  .reviews-hub {
    max-width: 100%;
  }
}

.reviews-frame {
  width: 100%;
}
/* Пока слайд тянут мышью, текст в карточке не выделяется (в покое цитату
   можно выделить и скопировать) */
.reviews-frame.is-dragging,
.reviews-frame.is-dragging * {
  -webkit-user-select: none;
  user-select: none;
}

/* ---------- карточка отзыва ---------- */
.card {
  --pad: clamp(1.25rem, 2.4vw, 3rem);

  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  /* Карточка держит высоту от экрана: все отзывы — одной высоты. Длинная
     цитата карточку не обрежет, а вырастит (слайды тянутся под высокий) */
  min-height: clamp(18rem, 40svh, 24rem);
  overflow: hidden;
  border-radius: var(--r);
  background-color: var(--color-surface-alt);
  color: var(--color-ink);
}
/* От планшета: слева цитата, справа фото — как на референсе (543 × 307).
   Порог 768px — тот же, что у референса */
@media (min-width: 768px) {
  .card {
    flex-direction: row;
    min-height: clamp(20rem, 42svh, 26rem);
  }
}

.card-body {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  /* Звёзды с цитатой и автор — одной группой по центру высоты: короткая
     цитата не оставляет пустоты между собой и автором */
  justify-content: center;
  gap: clamp(1.75rem, 5vh, 3.25rem);
  min-width: 0;
  padding: var(--pad);
}
@media (min-width: 768px) {
  .card-body {
    flex: 1.77 1 0;
  }
}

.card-lead {
  min-width: 0;
}
.card-stars {
  display: flex;
  gap: 0.3rem;
  color: var(--color-ink);
}
.card-star {
  width: 1rem;
  height: 1rem;
}

/* Цитата — крупно, как на референсе (24 px в колонке 479 px): от 20 px на
   телефоне до 28 px на большом экране */
.card-quote {
  margin: 1.25rem 0 0;
  font-size: clamp(1.25rem, 0.55vw + 1.05rem, 1.75rem);
  font-weight: 500;
  line-height: 1.38;
  letter-spacing: -0.015em;
  text-wrap: pretty;
  color: var(--color-ink);
}
.card-quote p {
  margin: 0;
}

.card-author {
  display: flex;
  align-items: center;
  gap: 0.875rem;
}
@media (min-width: 768px) {
  .card-author {
    gap: 0;
  }
}

/* Миниатюра фото у имени — телефон; от планшета фото занимает правую
   колонку карточки */
.card-thumb {
  flex: none;
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  overflow: hidden;
  border-radius: var(--radius-md);
  background-color: var(--color-canvas);
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--color-ink);
}
.card-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
@media (min-width: 768px) {
  .card-thumb {
    display: none;
  }
}

.card-who {
  min-width: 0;
}
.card-name {
  font-style: normal;
  font-weight: 600;
  line-height: 1.3;
}
.card-role {
  margin: 0.125rem 0 0;
  font-size: var(--text-small);
  line-height: 1.4;
  color: var(--color-ink-muted);
}

/* ---------- фото ---------- */
.card-media {
  position: relative;
  display: none;
  overflow: hidden;
  background-color: var(--color-espresso);
}
@media (min-width: 768px) {
  .card-media {
    display: block;
    flex: 1 1 0;
  }
}
.card-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* Ставший текущим слайд медленно оседает с лёгкого наезда */
.card.is-active .card-photo {
  animation: reviews-zoom 2.4s var(--ease-out) both;
}
@keyframes reviews-zoom {
  from {
    transform: scale(1.06);
  }
  to {
    transform: none;
  }
}
/* Без фото: эспрессо с бронзовым светом и призрачной кавычкой */
.card-blank {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      70% 62% at 100% 0%,
      rgba(196, 150, 102, 0.26) 0%,
      rgba(196, 150, 102, 0) 70%
    ),
    radial-gradient(
      64% 70% at 0% 100%,
      rgba(196, 150, 102, 0.14) 0%,
      rgba(196, 150, 102, 0) 70%
    ),
    linear-gradient(180deg, #31261c 0%, var(--color-espresso) 56%, #1c1510 100%);
}
.card-blank::after {
  content: '\201C';
  position: absolute;
  right: 0.02em;
  bottom: -0.16em;
  font-size: clamp(12rem, 24vw, 24rem);
  font-weight: 700;
  line-height: 1;
  color: rgba(246, 241, 231, 0.08);
}

/* ---------- стрелки и счётчик ---------- */
/* Только с JS: без него листать нечем */
.reviews-foot {
  flex: none;
  display: none;
  align-items: center;
  justify-content: center;
  gap: clamp(0.5rem, 1.2vw, 1rem);
  margin-top: var(--gap);
}
.has-js .reviews-foot {
  display: flex;
}

.reviews-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: clamp(2.75rem, 3.2vw, 3.25rem);
  height: clamp(2.75rem, 3.2vw, 3.25rem);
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
.reviews-btn:hover {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-canvas);
}
.reviews-btn:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 3px;
}
.reviews-btn:active {
  transform: translateY(1px);
}

.reviews-count {
  min-width: 4.75rem;
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.14em;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: var(--color-ink-muted);
}
.reviews-count span {
  opacity: 0.6;
}
</style>
