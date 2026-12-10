<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Media } from '#shared/types/payload'
import type { SilkRibbon } from '~/components/SilkBackdrop.vue'

/**
 * ProcessSteps — «Как мы работаем»: аккордеон шагов на весь экран
 * (редизайн по мотивам блока «How do we work» на primedecor.framer.website).
 *
 * Над аккордеоном — шапка главы: один заголовок, по центру, без линии.
 * Шапка и аккордеон вместе занимают ровно один экран (как в референсе):
 * аккордеон достаётся остаток высоты под шапкой, а по ширине он стоит в
 * контейнере, на одной линии с заголовком. В общем потоке страницы:
 * прокрутка проходит его насквозь и шагов не переключает.
 *
 * Панель активного шага раскрыта: фото шага (поле image в CMS) во всю
 * панель, крупный номер, срок, название и описание поверх нижнего
 * затемнения, внизу справа — подсказка и счётчик. Остальные панели сжаты в
 * узкие колонки: строка «Процесс / (02)» и вертикальное название у левого
 * края. Ширины панелей анимируются (flex-grow).
 *
 * Шаг меняется только наведением на сжатую панель — и остаётся активным,
 * когда курсор уходит (как на референсе). Тот же выбор шага — для тех, кто
 * навести не может: фокус с клавиатуры (Tab ходит по панелям) и клик или
 * касание.
 *
 * Содержимое панелей отступает от верха и от низа сцены на 1.5rem
 * (--top и --bottom у .panel).
 *
 * Без картинки (поле image пустое) раскрытая панель — тёмный эспрессо с
 * призрачным номером и шёлком (SilkBackdrop), как тёмные главы сайта.
 *
 * Без JS (нет .has-js) все панели раскрыты и равны: каждый шаг читается
 * целиком.
 *
 * На планшете и телефоне (<1024px) вместо аккордеона шаги идут слайдером
 * на готовом UCarousel из UI kit — слайд во всю ширину экрана, сверху
 * панель главы: название по центру, стрелки у правого края; снизу точки.
 * Скелет и отступы — как у «Наших работ» (BlocksPortfolioShowcase, .showcase).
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
  // Игнорируем технические props от PageSections
  id?: string
  blockType?: string
}>()

const payloadBase = useRuntimeConfig().public.payloadApiUrl as string
const pad = (n: number) => String(n).padStart(2, '0')

const defaultSteps: ProcessStep[] = [
  { num: '01', title: 'Брифинг и концепция', description: 'Изучаем задачи, образ жизни, референсы. Формируем концепцию и планировочное решение.', duration: '1–2 недели', sketch: 'plan' },
  { num: '02', title: '3D-визуализация', description: 'Создаём фотореалистичные рендеры каждого помещения. Вы видите результат до ремонта.', duration: '2–4 недели', sketch: 'iso' },
  { num: '03', title: 'Рабочая документация', description: 'Чертежи, спецификации, смета. Все материалы и оборудование — с точным указанием.', duration: '2–3 недели', sketch: 'elevation' },
  { num: '04', title: 'Авторский надзор', description: 'Контролируем ход ремонта, корректируем отклонения. Сдаём готовый объект под ключ.', duration: 'до сдачи', sketch: 'perspective' },
]

const displaySteps = computed<(Omit<ProcessStep, 'image'> & { image: Media | null })[]>(() =>
  (Array.isArray(props.steps) && props.steps.length > 0 ? props.steps : defaultSteps)
    .map(s => ({ ...s, image: populated(s.image ?? null) })),
)

function imageUrl(image: Media | null): string | null {
  if (!image?.url) return null
  return image.url.startsWith('http') ? image.url : `${payloadBase}${image.url}`
}

/* Ширина раскрытой панели относительно сжатой (flex-grow): при четырёх
   шагах раскрыта чуть больше половины экрана, сжатые — по колонке */
const OPEN_GROW = 3.4

/* ---------- активный шаг ---------- */
const active = ref(0)
let hoverTimer: ReturnType<typeof setTimeout> | null = null

/* Наведение — единственный способ листания: панель раскрывается и остаётся
   раскрытой, когда курсор уходит. Задержка короткая — курсор, просто
   летящий над аккордеоном поперёк, не раскрывает панели подряд */
function onEnter(i: number) {
  if (hoverTimer) clearTimeout(hoverTimer)
  hoverTimer = setTimeout(() => {
    active.value = i
  }, 90)
}
/* Курсор ушёл раньше задержки — шаг не переключаем */
function onLeave() {
  if (hoverTimer) clearTimeout(hoverTimer)
  hoverTimer = null
}
/* Клик, касание и фокус с клавиатуры выбирают тот же шаг для тех, кто не
   может навести (кнопка растянута на всю панель) */
function goToStep(i: number) {
  if (hoverTimer) clearTimeout(hoverTimer)
  hoverTimer = null
  active.value = i
}
onBeforeUnmount(() => {
  if (hoverTimer) clearTimeout(hoverTimer)
})

/* --- планшет и телефон (<lg): UCarousel из UI kit --- */
/** Доступ к API карусели. UCarousel (Nuxt UI 4.9) отдаёт наружу только
 *  emblaRef и emblaApi; типы самого embla в web-приложение не подняты,
 *  поэтому описаны только методы, которые здесь используются */
interface CarouselApi {
  scrollTo: (index: number) => void
  scrollPrev: () => void
  scrollNext: () => void
}
const carousel = ref<{ emblaApi?: CarouselApi } | null>(null)
const isCarousel = computed(() => displaySteps.value.length > 1)

/* Индекс текущего слайда — от карусели (событие select): наезд текущего
   слайда следует за ним при любом способе листания. Выборка может стать
   короче уже выбранного слайда — показываем первый */
const current = ref(0)
const liveIndex = computed(() => Math.min(current.value, displaySteps.value.length - 1))

function onSelect(index: number) {
  current.value = index
}

/* Стрелки — свои, в панели главы (как у «Наших работ»): строка UI kit
   остаётся только для точек */
const next = () => carousel.value?.emblaApi?.scrollNext()
const prev = () => carousel.value?.emblaApi?.scrollPrev()

/* Reduced motion: смена слайдов — без анимации. Узнаём на клиенте: до
   монтирования значение одинаковое на сервере и на клиенте, разметка
   первого рендера совпадает */
const reducedMotion = ref(false)

/* Карусель растянута на высоту сцены цепочкой flex: root → viewport →
   контейнер → слайд. Процентные высоты здесь не годятся: сцена получает
   высоту от flex-раскладки блока, и для детей она не определена. Точки —
   строкой под слайдом, в полях контейнера: слайд идёт без боковых полей,
   во всю ширину экрана */
const carouselUi = {
  root: 'flex w-full flex-col',
  viewport: 'flex flex-col flex-1 min-h-0',
  container: 'flex-1 items-stretch',
  item: 'flex',
  controls: 'mx-(--container-pad) mt-2.5 flex min-h-10 items-center justify-center gap-4',
  dots: 'static justify-center',
  dot: 'bg-line data-[state=active]:bg-(--color-ink)',
}

/* ---------- шёлк: панель без фото ---------- */
/* Широкая лента по диагонали и тонкий блик крест-накрест. Поле 1440×900
   растягивается на панель; слои шире панели на 7% с каждой стороны
   (в SilkBackdrop) */
const SILK: SilkRibbon[] = [
  {
    key: 'a',
    d: 'M -240 260 C 300 300 620 520 980 600 S 1440 760 1700 900',
    mid: [700, 560],
    normal: [-0.31, 0.95],
    band: 210,
    halo: 300,
    ends: [-240, 260, 1700, 900],
    duration: 28,
    delay: 0.4,
  },
  {
    key: 'b',
    d: 'M 240 -120 C 520 300 900 420 1180 720 S 1380 960 1460 1080',
    mid: [980, 540],
    normal: [-0.7, 0.71],
    band: 52,
    halo: 100,
    ends: [240, -120, 1460, 1080],
    duration: 22,
    delay: 0.8,
  },
]

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})
</script>

<template>
  <section class="process">
    <!-- ===== Планшет и телефон (<lg): слайдер шагов на UCarousel.
         Скрыт от lg в стилях (см. .process-m) ===== -->
    <div class="process-m">
      <header class="process-bar" data-reveal="fade">
        <h2 class="process-bar-title">{{ title || 'Как мы работаем' }}</h2>
        <div
          v-if="isCarousel"
          class="process-nav"
          role="group"
          aria-label="Переключение шагов"
        >
          <button
            type="button"
            class="process-nav-btn"
            aria-label="Предыдущий шаг"
            @click="prev"
          >
            <UIcon name="i-lucide-chevron-left" class="h-5 w-5" />
          </button>
          <button
            type="button"
            class="process-nav-btn"
            aria-label="Следующий шаг"
            @click="next"
          >
            <UIcon name="i-lucide-chevron-right" class="h-5 w-5" />
          </button>
        </div>
      </header>
      <p
        v-if="description"
        class="process-bar-desc"
        data-reveal="fade"
      >
        {{ description }}
      </p>

      <div
        class="process-stage"
        data-reveal="fade"
      >
        <UCarousel
          ref="carousel"
          v-slot="{ item, index }"
          :items="displaySteps"
          align="start"
          :loop="isCarousel"
          :dots="isCarousel"
          :duration="reducedMotion ? 0 : undefined"
          aria-label="Этапы работы"
          :ui="carouselUi"
          @select="onSelect"
        >
          <article class="process-card">
            <!-- Фото шага: во весь слайд; sizes — синтаксис NuxtImg, ключ —
                 верхняя граница экрана (слайдер показывается до 1024px) -->
            <div
              class="process-card-media"
              :class="{ 'is-live': index === liveIndex }"
              aria-hidden="true"
            >
              <NuxtImg
                v-if="imageUrl(item.image)"
                :src="imageUrl(item.image)!"
                alt=""
                sizes="1023:100vw"
                format="webp"
                :loading="index === 0 ? 'eager' : 'lazy'"
                decoding="async"
                class="process-card-img"
              />
              <div
                v-else
                class="process-card-fallback"
              >
                <span class="process-card-ghost">{{ item.num }}</span>
              </div>
              <div class="process-card-shade" />
            </div>

            <span
              class="process-card-num"
              aria-hidden="true"
            >{{ item.num }}</span>

            <div class="process-card-text">
              <p
                v-if="item.duration"
                class="process-card-duration"
              >
                {{ item.duration }}
              </p>
              <h3 class="process-card-title">{{ item.title }}</h3>
              <p
                v-if="item.description"
                class="process-card-desc"
              >
                {{ item.description }}
              </p>
            </div>
          </article>
        </UCarousel>
      </div>
    </div>

    <!-- ===== Десктоп (lg+): шапка главы и аккордеон — одна глава на экран ===== -->
    <div class="process-d hidden lg:flex container-app flex-col">
      <div
        class="process-head"
        data-reveal
      >
        <h2 class="sec-title">{{ title || 'Как мы работаем' }}</h2>
        <p
          v-if="description"
          class="process-lead"
        >
          {{ description }}
        </p>
      </div>

      <div class="process-scene">
        <ol class="process-panels">
          <li
            v-for="(step, i) in displaySteps"
            :key="step.num"
            class="panel"
            :class="{ 'is-open': active === i }"
            :style="{ '--w': active === i ? OPEN_GROW : 1 }"
            :aria-current="active === i ? 'step' : undefined"
            @mouseenter="onEnter(i)"
            @mouseleave="onLeave"
          >
            <!-- Фото шага во всю панель; без фото — тёмная панель с
                   призрачным номером и шёлком -->
            <div
              class="panel-media"
              aria-hidden="true"
            >
              <NuxtImg
                v-if="imageUrl(step.image)"
                :src="imageUrl(step.image)!"
                alt=""
                sizes="3xl:70vw"
                format="webp"
                :loading="i === 0 ? 'eager' : 'lazy'"
                decoding="async"
                class="panel-img"
              />
              <div
                v-else
                class="panel-fallback"
              >
                <SilkBackdrop
                  class="panel-silk"
                  :layers="SILK"
                />
                <span class="panel-ghost">{{ step.num }}</span>
              </div>
              <div class="panel-shade" />
            </div>

            <!-- Сжатая панель: номер и метка «Процесс», вертикальное
                   название и срок. Номер — там же и того же размера, что у
                   раскрытой панели: при раскрытии он лишь становится кремовым -->
            <div
              class="panel-label"
              aria-hidden="true"
            >
              <span class="panel-index">{{ step.num }}</span>
              <span class="panel-tag">Процесс</span>
            </div>
            <span
              class="panel-side"
              aria-hidden="true"
            >{{ step.title }}</span>
            <span
              v-if="step.duration"
              class="panel-term"
              aria-hidden="true"
            >{{ step.duration }}</span>

            <!-- Раскрытая панель -->
            <div class="panel-body">
              <span
                class="panel-num"
                aria-hidden="true"
              >{{ step.num }}</span>

              <div class="panel-foot">
                <div class="panel-text">
                  <p
                    v-if="step.duration"
                    class="panel-duration"
                  >
                    {{ step.duration }}
                  </p>
                  <h3 class="panel-title">{{ step.title }}</h3>
                  <p
                    v-if="step.description"
                    class="panel-desc"
                  >
                    {{ step.description }}
                  </p>
                </div>

                <!-- Подсказка зависит от устройства: мышь — наведение,
                       тач — нажатие -->
                <div
                  class="panel-meta"
                  aria-hidden="true"
                >
                  <span class="panel-hint">
                    <UIcon
                      name="i-lucide-mouse-pointer-2"
                      class="panel-hint-icon"
                    />
                    <span class="panel-hint-hover">Наведите на шаг</span>
                    <span class="panel-hint-tap">Нажмите на шаг</span>
                  </span>
                  <span class="panel-count">
                    {{ pad(active + 1) }} / {{ pad(displaySteps.length) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Кнопка растянута на всю панель: нажатие или касание в любой
                   её точке и фокус с клавиатуры раскрывают шаг, а название
                   остаётся настоящим h3 -->
            <button
              type="button"
              class="panel-go"
              :aria-label="`Показать шаг ${i + 1}: ${step.title}`"
              @click="goToStep(i)"
              @focus="goToStep(i)"
            />
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
 * Общее: палитра раскрытой панели — крем-текст и шампань-акцент,
 * как у тёмных глав («Наши работы»)
 * ========================================================= */
.process {
  --cream: #fdfaf3;
  --champagne: #e9cfa6;
  position: relative;
  background-color: var(--color-canvas);
}

/* =========================================================
 * Десктоп (lg+): глава на один экран — шапка главы сверху,
 * аккордеон занимает остаток высоты (в контейнере)
 * ========================================================= */

/* Вся глава — один экран: шапка + аккордеон видны целиком, без прокрутки
   внутри главы. Высота минимальная, а не жёсткая: на низком окне аккордеон
   держит свою минимальную высоту, и глава растёт — текст шагов не режется.
   Фолбэки: vh → svh → dvh */
.process-d {
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  /* Поля сверху и снизу — не меньше 120px, как у «Отзывов»; на очень высоком
     экране растут вместе с ним */
  padding-bottom: max(7.5rem, 8vh);
}

/* Шапка главы — в контейнере, заголовок по центру, без линии */
.process-head {
  flex: none;
  padding-top: max(7.5rem, 8vh);
  text-align: center;
}
.process-lead {
  max-width: 52ch;
  margin: 0.75rem auto 0;
  font-size: 1.0625rem;
  line-height: 1.5;
  color: var(--color-ink-muted);
}

/* Сцена — остаток экрана под шапкой, той же ширины, что и заголовок (глава
   стоит в контейнере); от заголовка её отделяет тот же отступ, что слайд от
   заголовка у «Отзывов». Не закрепляется: прокрутка проходит её насквозь,
   шаги листает только наведение. Ниже минимальной высоты текст шагов не
   помещается */
.process-scene {
  --r: clamp(16px, 1.6vw, 28px);

  flex: 1 1 auto;
  min-height: 20rem;
  margin-top: clamp(1.25rem, 2.5vw, 2rem);
  /* Панели тянутся на высоту сцены через flex, а не через height: 100% —
     сцена получает высоту от раскладки главы, и проценты для детей не
     определены (та же цепочка, что у слайдера ниже) */
  display: flex;
  overflow: hidden;
  /* Скругление — как у слайда «Наших работ»: сцена стоит с полями, а не
     от края до края экрана, и обрезает панели по своим углам */
  border-radius: var(--r);
  /* Браузер не берёт содержимое панелей за опору прокрутки (scroll
     anchoring): при раскрытии текст перелиновывается и смещается по
     вертикали — без этого страница дёргается на высоту строки при каждом
     наведении */
  overflow-anchor: none;
  background-color: var(--color-canvas);
}
.process-panels {
  display: flex;
  flex: 1 1 auto;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* ---------- панель ---------- */
/* По умолчанию (без JS) все панели равны и раскрыты: каждый шаг читается
   целиком. С JS (.has-js) одна панель раскрыта — её долю задаёт --w,
   остальные сжаты. Панель — контейнер запросов: содержимое подстраивается
   под её фактическую ширину */
.panel {
  --pad-x: clamp(1.25rem, 2vw, 2.5rem);
  --top: 1.5rem;
  --bottom: 1.5rem;

  position: relative;
  flex: 1 1 0;
  min-width: 0;
  container-type: inline-size;
  overflow: hidden;
  background-color: var(--color-surface-alt);
  transition:
    flex-grow 0.8s var(--ease-premium),
    background-color 0.6s var(--ease-premium);
}
.panel + .panel {
  border-left: 1px solid var(--color-line);
}
.has-js .panel {
  flex: var(--w, 1) 1 0;
}
.panel.is-open {
  background-color: var(--color-espresso);
}

/* ---------- фото шага / тёмная панель ---------- */
.panel-media {
  position: absolute;
  inset: 0;
  z-index: 0;
  background-color: var(--color-espresso);
}
.panel-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* Без фото: эспрессо с бронзовым светом, шёлком и призрачным номером */
.panel-fallback {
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
/* Шёлк раскрытой панели; в сжатой панель не видна — движение остановлено */
.panel-silk {
  z-index: 1;
}
.panel:not(.is-open) :deep(.silk-layer) {
  animation-play-state: paused;
}
.panel-ghost {
  position: absolute;
  right: 4%;
  bottom: 4%;
  z-index: 1;
  font-family: var(--font-display);
  font-size: clamp(10rem, 46vh, 36rem);
  font-weight: 700;
  line-height: 0.78;
  letter-spacing: -0.05em;
  color: rgba(246, 241, 231, 0.055);
}
/* Затемнение: снизу — под текст, сверху — под номер */
.panel-shade {
  position: absolute;
  inset: 0;
  z-index: 2;
  background:
    linear-gradient(
      to top,
      rgba(20, 14, 9, 0.88) 0%,
      rgba(20, 14, 9, 0.5) 26%,
      rgba(20, 14, 9, 0) 58%
    ),
    linear-gradient(to bottom, rgba(20, 14, 9, 0.58) 0%, rgba(20, 14, 9, 0) 22%);
}
/* Слои складываются: сжатая панель прячет фото и текст, раскрытая — метку
   и вертикальное название. Раскрытие — с наездом камеры и после того, как
   панель успела расшириться; складывание — сразу */
.has-js .panel:not(.is-open) .panel-media {
  opacity: 0;
  visibility: hidden;
  transform: scale(1.05);
  transition:
    opacity 0.45s var(--ease-premium),
    transform 1.3s var(--ease-premium),
    visibility 0s linear 0.45s;
}
.has-js .panel.is-open .panel-media {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition:
    opacity 0.7s var(--ease-premium) 0.12s,
    transform 1.5s var(--ease-premium) 0.12s,
    visibility 0s;
}

/* ---------- сжатая панель ---------- */
/* Номер шага и под ним метка «Процесс» — у левого края под шапкой.
   Без JS панель раскрыта и номер уже есть у неё */
.panel-label {
  position: absolute;
  inset-inline: var(--pad-x) auto;
  top: var(--top);
  z-index: 2;
  display: none;
  flex-direction: column;
  align-items: flex-start;
  pointer-events: none;
  transition: opacity 0.4s var(--ease-premium) 0.25s;
}
.has-js .panel-label {
  display: flex;
}
/* Призрачный номер: то же место и размер, что у номера раскрытой панели */
.panel-index {
  font-family: var(--font-display);
  font-size: clamp(2.75rem, 7.5vh, 6rem);
  font-weight: 700;
  line-height: 0.9;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  color: var(--color-ink);
  opacity: 0.18;
}
.panel-tag {
  margin-top: 0.625rem;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-ink-muted);
}
/* Название — вертикальной строкой снизу вверх, у левого края. Не длиннее
   доли высоты панели: длинные названия ложатся в две строки */
.panel-side {
  position: absolute;
  left: var(--pad-x);
  bottom: var(--bottom);
  z-index: 2;
  display: none;
  writing-mode: vertical-rl;
  rotate: 180deg;
  max-inline-size: 58%;
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.25rem, 1.75vw, 2rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--color-ink);
  pointer-events: none;
  transition: opacity 0.4s var(--ease-premium) 0.25s;
}
.has-js .panel-side {
  display: block;
}
.has-js .panel.is-open .panel-label,
.has-js .panel.is-open .panel-side,
.has-js .panel.is-open .panel-term {
  opacity: 0;
  transition-duration: 0.25s;
  transition-delay: 0s;
}
/* Срок шага — справа внизу колонки, на одной линии с названием */
.panel-term {
  position: absolute;
  right: var(--pad-x);
  bottom: var(--bottom);
  z-index: 2;
  display: none;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--color-ink-muted);
  pointer-events: none;
  transition: opacity 0.4s var(--ease-premium) 0.25s;
}
.has-js .panel-term {
  display: block;
}
/* Узкая колонка (много шагов или окно 1024–1350px): срок не помещается
   рядом с названием — остаётся название. Два класса, как у правила, которое
   срок показывает: с одним оно сильнее, и срок остаётся поверх названия */
@container (max-width: 189px) {
  .has-js .panel-term {
    display: none;
  }
}

/* ---------- раскрытая панель ---------- */
.panel-body {
  position: absolute;
  inset: 0;
  z-index: 3;
  color: var(--cream);
  pointer-events: none;
}
.has-js .panel:not(.is-open) .panel-body {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.3s var(--ease-premium),
    visibility 0s linear 0.3s;
}
.has-js .panel.is-open .panel-body {
  opacity: 1;
  visibility: visible;
  transition:
    opacity 0.6s var(--ease-premium) 0.4s,
    visibility 0s;
}

/* Номер шага — крупный, у левого края под шапкой */
.panel-num {
  position: absolute;
  top: var(--top);
  left: var(--pad-x);
  font-family: var(--font-display);
  font-size: clamp(2.75rem, 7.5vh, 6rem);
  font-weight: 700;
  line-height: 0.9;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  color: var(--cream);
}

/* Нижняя строка: слева срок, название и описание, справа — подсказка
   и счётчик. Текст занимает всю ширину между ними — названия шагов
   укладываются в строку; в узкой панели правый блок переносится под текст */
.panel-foot {
  position: absolute;
  inset-inline: var(--pad-x);
  bottom: var(--bottom);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.875rem clamp(1.5rem, 3vw, 3.5rem);
}
.panel-text {
  flex: 1 1 0;
  min-width: 0;
}
.panel-duration {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--champagne);
}
.panel-title {
  margin: 0.5rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 4.8vh, 3.75rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1.04;
  color: var(--cream);
  text-wrap: balance;
  text-shadow: 0 2px 28px rgba(0, 0, 0, 0.35);
}
.panel-desc {
  max-width: 52ch;
  margin: 0.75rem 0 0;
  font-size: clamp(0.9375rem, 1.55vh, 1.0625rem);
  line-height: 1.5;
  color: rgba(246, 241, 231, 0.78);
}
.panel-meta {
  display: none;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.625rem;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(246, 241, 231, 0.74);
}
.has-js .panel-meta {
  display: flex;
}
.panel-hint {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
}
/* Устройство без мыши (тач): шаги переключает нажатие, а не наведение */
.panel-hint-tap {
  display: none;
}
@media (hover: none) {
  .panel-hint-hover {
    display: none;
  }
  .panel-hint-tap {
    display: inline;
  }
}
/* Указка подсказки мягко ведёт в сторону сжатых панелей */
.panel-hint-icon {
  width: 0.875rem;
  height: 0.875rem;
  animation: process-hint 2.2s var(--ease-in-out) infinite;
}
@keyframes process-hint {
  0%,
  100% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(4px);
  }
}

/* Кнопка панели растянута на всю панель. Кольцо фокуса — внутри панели:
   у раскрытой оно кремовое — эспрессо на фото и эспрессо не видно */
.panel-go {
  position: absolute;
  inset: 0;
  z-index: 5;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}
.panel.is-open .panel-go {
  cursor: default;
}
.panel-go:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: -6px;
}
.panel.is-open .panel-go:focus-visible {
  outline-color: var(--cream);
}
/* Крайние панели срезаны скруглением сцены: кольцо фокуса в них идёт по
   дуге, иначе его угол оставался бы за скруглением */
.panel:first-child > .panel-go {
  border-radius: var(--r) 0 0 var(--r);
}
.panel:last-child > .panel-go {
  border-radius: 0 var(--r) var(--r) 0;
}

/* Reduced motion: глобальное правило (main.css) гасит длительности
   переходов, но не их задержки — задержки раскрытия снимаем здесь */
@media (prefers-reduced-motion: reduce) {
  .panel,
  .panel-media,
  .panel-body,
  .panel-label,
  .panel-side,
  .panel-term {
    transition-delay: 0s;
  }
}

/* =========================================================
 * Планшет и телефон (<lg): слайдер шагов
 * Скелет и отступы — как у «Наших работ» (.showcase в
 * BlocksPortfolioShowcase): весь вьюпорт
 * ========================================================= */
.process-m {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  padding-top: clamp(0.5rem, 1.2vh, 1rem);
  padding-bottom: clamp(0.75rem, 1.6vh, 1.25rem);
  background-color: var(--color-canvas);
}
@media (max-width: 767px) {
  /* Поля минимальные: слайд занимает всю ширину экрана */
  .process-m {
    --container-pad: 12px;
  }
}

/* Панель главы: название по центру, стрелки — у правого края. Крайние
   колонки равны, пока стрелкам хватает места; на узком телефоне правая
   держит ширину стрелок, и название встаёт чуть левее центра — не наезжая
   на них */
.process-bar {
  position: relative;
  z-index: 40;
  flex: none;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  column-gap: 0.75rem;
  margin-inline: var(--container-pad);
  margin-bottom: 0.625rem;
  text-align: center;
}
.process-bar-title {
  grid-column: 2;
  grid-row: 1;
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1;
  white-space: nowrap;
  color: var(--color-ink);
}
.process-nav {
  grid-column: 3;
  grid-row: 1;
  justify-self: end;
  flex: none;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.process-nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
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
.process-nav-btn:hover {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-canvas);
}
.process-nav-btn:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 3px;
}
.process-bar-desc {
  flex: none;
  margin: 0.625rem var(--container-pad) 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  text-align: center;
  color: var(--color-ink-muted);
}

/* Сцена занимает остаток экрана — слайд растягивается на её высоту */
.process-stage {
  position: relative;
  z-index: 10;
  flex: 1 1 auto;
  min-height: 18rem;
  display: flex;
}

/* Карточка шага: фото во весь слайд, текст — поверх нижнего затемнения.
   Ширина — явная: слайд карусели сам flex-контейнер, и без неё карточка
   сжималась бы по самому длинному тексту (на планшете не доходила до
   правого края) */
.process-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: 100%;
  overflow: hidden;
  background-color: var(--color-espresso);
  color: var(--cream);
  font-family: var(--font-display);
}
.process-card-media {
  position: absolute;
  inset: 0;
}
/* Ставший текущим слайд медленно оседает с лёгкого наезда */
.process-card-media.is-live .process-card-img {
  animation: process-zoom 2.4s var(--ease-out) both;
}
@keyframes process-zoom {
  from {
    transform: scale(1.06);
  }
  to {
    transform: none;
  }
}
.process-card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.process-card-fallback {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      70% 62% at 100% 0%,
      rgba(196, 150, 102, 0.26) 0%,
      rgba(196, 150, 102, 0) 70%
    ),
    linear-gradient(180deg, #31261c 0%, var(--color-espresso) 56%, #1c1510 100%);
}
.process-card-ghost {
  position: absolute;
  top: 14%;
  right: 4%;
  font-size: clamp(9rem, 46vw, 17rem);
  font-weight: 700;
  line-height: 0.78;
  letter-spacing: -0.05em;
  color: rgba(246, 241, 231, 0.06);
}
.process-card-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      to top,
      rgba(20, 14, 9, 0.92) 0%,
      rgba(20, 14, 9, 0.56) 30%,
      rgba(20, 14, 9, 0) 62%
    ),
    linear-gradient(to bottom, rgba(20, 14, 9, 0.6) 0%, rgba(20, 14, 9, 0) 24%);
}
.process-card-num {
  position: absolute;
  top: 1.25rem;
  left: 1.25rem;
  font-size: clamp(2.5rem, 10vw, 3.5rem);
  font-weight: 700;
  line-height: 0.9;
  letter-spacing: -0.04em;
  color: var(--cream);
}
.process-card-text {
  position: relative;
  padding: 1.25rem;
}
.process-card-duration {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--champagne);
}
.process-card-title {
  margin: 0.5rem 0 0;
  font-size: clamp(1.5rem, 6.4vw, 2.125rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.06;
  color: var(--cream);
  text-wrap: balance;
}
.process-card-desc {
  max-width: 56ch;
  margin: 0.625rem 0 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: rgba(246, 241, 231, 0.78);
}

/* От lg — аккордеон, слайдер скрыт */
@media (min-width: 1024px) {
  .process-m {
    display: none;
  }
}
</style>
