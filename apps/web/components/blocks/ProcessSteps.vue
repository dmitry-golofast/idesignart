<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Media } from '#shared/types/payload'

/**
 * ProcessSteps — процесс работы.
 *
 * Десктоп (lg+) — закреплённая (pinned) сцена во весь экран, как соседние
 * главы. Механика: секция высотой N×60vh, внутри — прилипающая сцена;
 * прокрутка внутри секции листает шаги, сама страница при этом стоит.
 * Раскладка — две колонки: слева блоки шагов (номер, срок, название,
 * описание) — все видны сразу, активный залит эспрессо; справа — картинка
 * активного шага (поле image в CMS): слои кроссфейдятся с лёгким наездом
 * камеры, без картинки — эспрессо-градиент с номером. Клик по блоку
 * прокручивает к зоне шага. Шапка главы (номер + заголовок) появляется
 * fade-up при входе секции (data-reveal, как sec-head других глав), затем
 * видна всегда; hairline под ней — линия-прогресс, заполняется золотом
 * по мере прохождения шагов.
 *
 * На мобильных (<lg) пиннинг отключён: шаги идут слайдером на готовом
 * UCarousel из UI kit — карточка шага с картинкой, свайп, стрелки и точки.
 * Под слайдами — по центру точки (= числу шагов), стрелки слева и справа
 * от них: та же строка, что на телефоне в «Наших работах».
 * Отступы блока — как у «Наших работ» (BlocksPortfolioShowcase, .showcase).
 * Данные из CMS (props.steps) или дефолтные.
 */

interface ProcessStep {
  num: string
  title: string
  description: string
  duration?: string
  image?: Media | number | null
  sketch?: 'plan' | 'iso' | 'elevation' | 'perspective' | string | null
}

const props = defineProps<{
  eyebrow?: string
  title?: string
  description?: string
  steps?: ProcessStep[]
  /** Номер главы — присваивается по порядку блоков на странице (PageSections) */
  num?: number
  // Игнорируем технические props от PageSections
  id?: string
  blockType?: string
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string

const secNum = computed(() => String(props.num ?? 1).padStart(2, '0'))

/* Высота зоны прокрутки на шаг (в vh). Меньше 100 — слайды листаются
   меньшим количеством оборотов колеса: за шаг пользователь прокручивает
   M − 100vh/N (при M=60 и 4 шагах — 35vh вместо 75vh). Минимум 120vh —
   чтобы sticky-сцена успевала прилипнуть даже при одном шаге */
const STEP_SCROLL_VH = 60
const sectionHeightVh = computed(() =>
  Math.max(120, displaySteps.value.length * STEP_SCROLL_VH),
)

const defaultSteps: ProcessStep[] = [
  { num: '01', title: 'Брифинг и концепция', description: 'Изучаем задачи, образ жизни, референсы. Формируем концепцию и планировочное решение.', duration: '1–2 недели', sketch: 'plan' },
  { num: '02', title: '3D-визуализация', description: 'Создаём фотореалистичные рендеры каждого помещения. Вы видите результат до ремонта.', duration: '2–4 недели', sketch: 'iso' },
  { num: '03', title: 'Рабочая документация', description: 'Чертежи, спецификации, смета. Все материалы и оборудование — с точным указанием.', duration: '2–3 недели', sketch: 'elevation' },
  { num: '04', title: 'Авторский надзор', description: 'Контролируем ход ремонта, корректируем отклонения. Сдаём готовый объект под ключ.', duration: 'до сдачи', sketch: 'perspective' },
]

const displaySteps = computed<(Omit<ProcessStep, 'image'> & { image: Media | null })[]>(() =>
  (Array.isArray(props.steps) && props.steps.length > 0 ? props.steps : defaultSteps)
    .map((s) => ({ ...s, image: populated(s.image ?? null) })),
)

function imageUrl(image: Media | null): string | null {
  if (!image?.url) return null
  return image.url.startsWith('http') ? image.url : `${payloadBase}${image.url}`
}

/* --- мобильный слайдер (<lg): UCarousel из UI kit --- */
const isCarousel = computed(() => displaySteps.value.length > 1)

/* Стрелки — размером как у «Наших работ» на телефоне (40px): size lg
   в UI kit (иконка 20px) + паддинг вокруг неё. С явным size и без
   паддинга иконка прилипает к краю кружка (тот же приём, что в
   GalleryCarousel) */
const prevButton = { size: 'lg' as const, class: 'p-2.5', 'aria-label': 'Предыдущий шаг' }
const nextButton = { size: 'lg' as const, class: 'p-2.5', 'aria-label': 'Следующий шаг' }

/* Управление — строкой под слайдами, как в «Наших работах» на телефоне:
   по центру точки (= числу шагов), стрелки слева и справа от них; отступ
   от слайда до строки — тот же (--controls-gap, задан на .process-stage).
   UI kit по умолчанию кладёт их поверх карусели: стрелки по краям слайда,
   точки по центру под ним — позиции сброшены. В разметке UI kit обе стрелки
   лежат в одном wrapper'е до точек: wrapper растворяется (contents),
   стрелки встают детьми строки, order разводит их по краям точек.
   Карусель растянута на высоту сцены цепочкой flex: root → viewport →
   контейнер → слайд. Процентные высоты здесь не годятся: сцена получает
   высоту от flex-раскладки секции, и для детей она не определена */
const carouselUi = {
  root: 'flex w-full flex-col',
  viewport: 'flex flex-col flex-1 min-h-[20rem]',
  container: 'flex-1 items-stretch',
  item: 'flex',
  controls: 'mt-[var(--controls-gap)] flex items-center justify-center gap-4',
  arrows: 'contents',
  prev: 'static translate-y-0 order-1',
  next: 'static translate-y-0 order-3',
  dots: 'static justify-center order-2',
  dot: 'bg-[var(--color-line)] data-[state=active]:bg-[var(--color-ink)]',
}

/* --- scroll-driven состояние --- */
const rootEl = ref<HTMLElement | null>(null)
const progress = ref(0)
// Порог переключения — на полшага позже середины: сцена меняется, когда
// следующая шаг-зона уже наполовину пройдена, а не на границе шага
const active = computed(() => {
  const n = displaySteps.value.length
  return Math.min(n - 1, Math.max(0, Math.floor((progress.value - 0.5 / n) * n)))
})
function updateProgress() {
  const el = rootEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const scrollable = el.offsetHeight - window.innerHeight
  const passed = Math.min(Math.max(-rect.top, 0), scrollable)
  progress.value = scrollable > 0 ? passed / scrollable : 0
}

/* Клик по блоку шага (десктоп): прокручивает к зоне шага — он становится
   активным и остаётся им, пока не продолжим скролл. Целевой прогресс —
   середина зоны шага (шаг активен на отрезке (i + 0.5)/n … (i + 1.5)/n);
   для первого — 0 (сцена только прилипла), для последнего — не до конца:
   дальше начинается следующая секция. Плавность — от scroll-behavior у html
   (main.css), там же она снимается для prefers-reduced-motion */
function goToStep(i: number) {
  const el = rootEl.value
  const n = displaySteps.value.length
  if (!el || n === 0) return
  const p = i === 0 ? 0 : i === n - 1 ? 1 - 0.25 / n : (i + 1) / n
  const top =
    el.getBoundingClientRect().top +
    window.scrollY +
    p * (el.offsetHeight - window.innerHeight)
  if (Math.abs(top - window.scrollY) < 2) return
  window.scrollTo(0, top)
}
/* Без rAF-очереди (как в PortfolioShowcase): один getBoundingClientRect на
   событие — дёшево. rAF-throttle здесь опасен: во вьюпортах с приостановленным
   rAF (скрытые панели, webview-превью) колбэк не срабатывает, флаг залипает и
   прогресс замирает навсегда */
function onScroll() {
  updateProgress()
}
onMounted(() => {
  updateProgress()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <section class="relative">
    <!-- ===== Desktop (lg+): закреплённая сцена — блоки шагов слева,
         картинка активного шага справа; прокрутка листает шаги ===== -->
    <div
      ref="rootEl"
      class="relative hidden lg:block"
      :style="{ height: `${sectionHeightVh}vh` }"
    >
      <div class="process-scene">
        <!-- Шапка главы: появляется fade-up при входе секции (как sec-head
             других глав, например «Чем мы можем помочь»), затем видна всегда -->
        <div class="process-head container-app" data-reveal>
          <div class="sec-head">
            <span class="sec-num" aria-hidden="true">{{ secNum }}</span>
            <h2 class="sec-title">{{ title || 'Как мы работаем' }}</h2>
          </div>
          <!-- Линия-прогресс: заполняется золотом по мере прохождения шагов -->
          <div class="process-progress" aria-hidden="true">
            <div
              class="process-progress-fill"
              :style="{ transform: `scaleX(${progress})` }"
            />
          </div>
        </div>

        <!-- Две колонки: блоки шагов и картинка активного шага -->
        <div
          class="process-body container-app"
          data-reveal="fade"
          style="--reveal-delay: 150ms"
        >
          <ol class="process-steps">
            <li
              v-for="(step, i) in displaySteps"
              :key="step.num"
              class="step"
              :class="{ 'is-active': active === i }"
              :aria-current="active === i ? 'step' : undefined"
            >
              <div class="step-top">
                <span class="step-num">{{ step.num }}</span>
                <span v-if="step.duration" class="step-duration">{{ step.duration }}</span>
              </div>
              <h3 class="step-title">{{ step.title }}</h3>
              <p v-if="step.description" class="step-desc">{{ step.description }}</p>
              <!-- Кнопка растянута на весь блок: нажатие в любой его точке
                   прокручивает к зоне шага, а название остаётся настоящим h3 -->
              <button
                type="button"
                class="step-go"
                :aria-label="`Показать шаг ${i + 1}: ${step.title}`"
                @click="goToStep(i)"
              />
            </li>
          </ol>

          <div class="process-media" aria-hidden="true">
            <!-- Картинки шагов: кроссфейд с лёгким наездом камеры -->
            <div
              v-for="(step, i) in displaySteps"
              :key="step.num"
              class="media-layer"
              :class="{ 'is-active': active === i }"
            >
              <img
                v-if="imageUrl(step.image)"
                class="media-img"
                :src="imageUrl(step.image)!"
                alt=""
                loading="lazy"
                decoding="async"
              />
              <!-- Фолбэк без картинки: эспрессо-градиент + призрачный номер -->
              <div v-else class="media-fallback">
                <span class="media-ghost">{{ step.num }}</span>
              </div>
            </div>

            <!-- Затемнение снизу — под строку с подсказкой и счётчиком -->
            <div class="media-shade" />
            <div class="media-foot">
              <span class="media-hint">
                <UIcon name="i-lucide-arrow-down" class="media-hint-icon" />
                Листайте вниз
              </span>
              <span class="media-count">
                {{ String(active + 1).padStart(2, '0') }} / {{ String(displaySteps.length).padStart(2, '0') }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== Mobile (<lg): слайдер шагов на UCarousel из UI kit.
         Скрыт от lg в стилях (см. .process-m) ===== -->
    <div class="process-m">
      <div class="sec-head" data-reveal>
        <span class="sec-num" aria-hidden="true">{{ secNum }}</span>
        <h2 class="sec-title">{{ title || 'Как мы работаем' }}</h2>
      </div>
      <p v-if="description" class="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--color-ink-muted)]">
        {{ description }}
      </p>

      <div class="process-stage" data-reveal="fade">
        <UCarousel
          v-slot="{ item }"
          :items="displaySteps"
          align="start"
          :loop="isCarousel"
          :arrows="isCarousel"
          :dots="isCarousel"
          prev-icon="i-lucide-chevron-left"
          next-icon="i-lucide-chevron-right"
          :prev="prevButton"
          :next="nextButton"
          aria-label="Этапы работы"
          :ui="carouselUi"
        >
          <article
            class="relative flex w-full flex-col justify-end overflow-hidden rounded-[var(--radius-lg)] bg-[var(--color-espresso)] p-[clamp(1.25rem,4.5vw,1.75rem)] text-[#f6f1e7]"
          >
            <img
              v-if="imageUrl(item.image)"
              class="absolute inset-0 h-full w-full object-cover"
              :src="imageUrl(item.image)!"
              alt=""
              loading="lazy"
            />
            <div v-else class="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_20%,var(--color-espresso-soft),var(--color-espresso))]" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/78 via-black/35 to-black/20" aria-hidden="true" />

            <div class="relative">
              <p class="meta-label !text-[#f6f1e7]/80">
                Шаг {{ item.num }}<template v-if="item.duration"> — {{ item.duration }}</template>
              </p>
              <h3 class="mt-3 text-[26px] leading-tight font-bold tracking-[-0.02em] text-[#f6f1e7]">
                {{ item.title }}
              </h3>
              <p class="mt-3 text-[15px] leading-relaxed text-[#f6f1e7]/75">
                {{ item.description }}
              </p>
            </div>
          </article>
        </UCarousel>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
 * Десктоп (lg+): закреплённая сцена — блоки шагов слева,
 * картинка активного шага справа
 * ========================================================= */

/* Сцена — весь вьюпорт, как .svc-full у «Чем мы можем помочь» и .showcase
   у «Наших работ»: sticky-шапка перекрывает верхние 76px, padding-top это
   компенсирует. Фолбэки: vh → svh → dvh */
.process-scene {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100svh;
  height: 100dvh;
  padding-top: calc(var(--header-height, 76px) + clamp(1.25rem, 3vh, 2.5rem));
  padding-bottom: clamp(1.25rem, 2.5vh, 2rem);
  overflow: hidden;
  background-color: var(--color-canvas);
}

/* Шапка главы — общий .sec-head (номер + заголовок + hairline) */
.process-head {
  position: relative;
}

/* Линия-прогресс: золотая полоса ровно по hairline — нижней границе шапки */
.process-progress {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 1px;
  overflow: hidden;
  pointer-events: none;
}
.process-progress-fill {
  height: 100%;
  background-color: var(--color-gold);
  transform-origin: left;
  transform: scaleX(0);
}

/* Две колонки: блоки шагов (~1/3) и картинка (~2/3), обе на всю высоту
   остатка экрана. Колонке блоков задан минимум (408px): уже на двух
   строках описания не помещаются и обрезаются. До 1280 блоки ещё шире
   (9:11) — узкому экрану иначе не хватает места под текст */
.process-body {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(25.5rem, 1fr) minmax(0, 1.9fr);
  grid-template-rows: minmax(0, 1fr);
  gap: clamp(1.25rem, 2.5vw, 3rem);
  margin-top: clamp(1.25rem, 2.5vh, 2rem);
}
@media (max-width: 1279px) {
  .process-body {
    grid-template-columns: minmax(0, 9fr) minmax(0, 11fr);
  }
}

/* ---------- слева: блоки шагов ---------- */
/* Равной высоты: делят колонку поровну, содержимое — по центру блока.
   Размеры заданы от высоты экрана (vh): четырём блокам с описанием нужно
   уместиться под шапкой при любой высоте — на 768px это впритык
   (см. «низкие экраны» ниже), на больших экранах блоки растут вместе с ним */
.process-steps {
  display: flex;
  flex-direction: column;
  gap: clamp(0.5rem, 1.1vh, 1rem);
  min-height: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step {
  position: relative;
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(0.6875rem, 1.6vh, 1.5rem) clamp(1rem, 1.4vw, 1.75rem);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  transition:
    background-color var(--duration-base) var(--ease-premium),
    border-color var(--duration-base) var(--ease-premium);
}
.step:not(.is-active):hover {
  border-color: var(--color-ink-muted);
}
/* Активный блок — эспрессо-заливка с крем-текстом, как карточки шагов
   на телефоне; номер — золотом (золото на сайте — только деталь) */
.step.is-active {
  background-color: var(--color-espresso);
  border-color: var(--color-espresso);
}

/* Верх блока: номер шага (крупный, как номера глав) и срок */
.step-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.25rem;
}
.step-num {
  font-family: var(--font-display);
  font-size: clamp(1.375rem, 3.1vh, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--color-espresso);
  opacity: 0.3;
  transition:
    color var(--duration-base) var(--ease-premium),
    opacity var(--duration-base) var(--ease-premium);
}
.step-duration {
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-ink-muted);
  transition: color var(--duration-base) var(--ease-premium);
}

.step-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.25rem, 2.6vh, 2rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--color-ink);
  transition: color var(--duration-base) var(--ease-premium);
}

/* Описание — не длиннее двух строк: высоту блоков делит экран, длинный
   текст обрезается многоточием */
.step-desc {
  margin: 0.375rem 0 0;
  font-size: clamp(0.875rem, 1.5vh, 1.125rem);
  line-height: 1.5;
  color: var(--color-ink-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color var(--duration-base) var(--ease-premium);
}

.step.is-active .step-num {
  color: var(--color-gold);
  opacity: 1;
}
.step.is-active .step-duration {
  color: rgba(246, 241, 231, 0.62);
}
.step.is-active .step-title {
  color: #fdfaf3;
}
.step.is-active .step-desc {
  color: rgba(246, 241, 231, 0.72);
}

/* Кнопка блока растянута на весь блок. Фокус-кольцо — внутри блока:
   снаружи на эспрессо-заливке эспрессо-кольцо не видно, поэтому у
   активного оно кремовое */
.step-go {
  position: absolute;
  inset: 0;
  padding: 0;
  border: none;
  border-radius: inherit;
  background: transparent;
  cursor: pointer;
}
.step-go:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: -6px;
}
.step.is-active .step-go:focus-visible {
  outline-color: #f6f1e7;
}

/* ---------- справа: картинка активного шага ---------- */
.process-media {
  position: relative;
  min-height: 0;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background-color: var(--color-surface-alt);
}
/* Слои картинок лежат друг на друге; активный проявляется и «оседает»
   из лёгкого зума. Уходящий гаснет — наезд у него почти не виден */
.media-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
  transform: scale(1.04);
  transition:
    opacity 0.7s var(--ease-premium),
    transform 1.3s var(--ease-premium);
}
.media-layer.is-active {
  opacity: 1;
  transform: none;
}
.media-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.media-fallback {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    120% 90% at 70% 20%,
    var(--color-espresso-soft),
    var(--color-espresso)
  );
}
.media-ghost {
  position: absolute;
  top: 50%;
  right: 6%;
  translate: 0 -50%;
  font-family: var(--font-display);
  font-size: clamp(6rem, 18vw, 20rem);
  font-weight: 700;
  letter-spacing: -0.05em;
  line-height: 1;
  color: rgba(246, 241, 231, 0.06);
}

/* Затемнение снизу — под строку с подсказкой и счётчиком */
.media-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(24, 18, 13, 0.62) 0%,
    rgba(24, 18, 13, 0) 32%
  );
  pointer-events: none;
}
.media-foot {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: clamp(1rem, 2.4vh, 1.75rem) clamp(1.25rem, 1.6vw, 2rem);
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(246, 241, 231, 0.78);
}
.media-hint {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
}
/* Стрелка подсказки мягко «кивает» вниз: страница стоит, а листать нужно */
.media-hint-icon {
  width: 0.875rem;
  height: 0.875rem;
  animation: process-hint 2.2s var(--ease-in-out) infinite;
}
@keyframes process-hint {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(4px);
  }
}

/* ---------- низкие экраны (ноутбуки 1366×768, планшет 1024×768) ----------
   Четыре блока с описанием не помещаются под шапкой в полный рост:
   ужимаем отступы сцены и шапки — блокам отходит ещё ~45px */
@media (min-width: 1024px) and (max-height: 800px) {
  .process-scene {
    padding-top: calc(var(--header-height, 76px) + 0.75rem);
    padding-bottom: 0.75rem;
  }
  .process-head .sec-head {
    padding-bottom: 1rem;
  }
  .process-body {
    margin-top: 0.75rem;
  }
}

/* Очень низкие: описание в блоках скрываем — остаются номер, срок
   и название */
@media (min-width: 1024px) and (max-height: 699px) {
  .step-desc {
    display: none;
  }
}

/* ---------- мобильный (<lg): слайдер шагов ----------
   Скелет и отступы — как у «Наших работ» (.showcase в BlocksPortfolioShowcase):
   весь вьюпорт; сверху зона sticky-шапки + зазор — когда блок докручен до
   верха экрана, заголовок главы виден под шапкой, а не спрятан за ней */
.process-m {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  padding-top: calc(var(--header-height, 76px) + clamp(1.25rem, 3vh, 2.5rem));
  padding-bottom: clamp(1.25rem, 2.5vh, 2rem);
  /* Блок показывается только до lg: на этой ширине формула полей .showcase
     (max с половиной запаса до container-max) даёт просто container-pad */
  padding-inline: var(--container-pad);
  background-color: var(--color-canvas);
}

/* Сцена занимает остаток экрана — слайд растягивается на её высоту.
   --controls-gap — отступ от слайда до строки управления, тот же, что
   в «Наших работах» (.stage + .controls в BlocksPortfolioShowcase): там
   строка идёт после сцены, и отступ складывается из нижнего паддинга
   сцены и margin-top строки. Здесь строка лежит внутри карусели, то есть
   внутри сцены, — паддинг сцены оказывается под строкой, поэтому всю
   сумму кладём в её margin-top */
.process-stage {
  --controls-gap: calc(
    clamp(1.25rem, 3.5vh, 2.75rem) + clamp(0.9rem, 2vh, 1.5rem)
  );
  flex: 1 1 auto;
  display: flex;
  padding-block: clamp(1.25rem, 3.5vh, 2.75rem);
}

@media (max-width: 767px) {
  .process-m {
    padding-inline: 12px;
  }
}

/* От lg — закреплённая сцена, мобильный блок скрыт. Утилита lg:hidden
   здесь не работает: scoped-правило .process-m (display: flex) выше
   по специфичности */
@media (min-width: 1024px) {
  .process-m {
    display: none;
  }
}
</style>
