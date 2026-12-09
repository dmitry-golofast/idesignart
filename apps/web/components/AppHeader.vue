<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

/**
 * AppHeader — шапка сайта (редизайн v3, язык ayocin; раскладка — как на
 * референсе primedecor). Бренд слева, навигация прижата вправо — к телефону
 * и CTA-пилюле со стрелкой-орбом («Order Now»-стиль). Шапка не липкая:
 * стоит над первым экраном и уезжает вместе со страницей; на главной,
 * где первым блоком лежит hero с фото-фоном, — поверх него, прозрачная
 * (см. стили .hd). Контент из global «header»
 * (CMS): пункты меню, кнопка действия. Авторизованным (cookie сессии
 * Payload — см. useAuth) кнопка перекрывается на «В личный кабинет»
 * со ссылкой на /admin. Телефон из CMS не приходит —
 * берётся из контактов Settings, затем из env-переменной.
 * Оформление в CMS не живёт — цвета/шрифты берутся из дизайн-токенов
 * tokens.css, размеры зашиты в scoped-стилях этого компонента.
 * Бренд — из Settings. Пока данные CMS пустые, работают дефолты.
 */
interface NavItemData {
  label?: string | null
  href?: string | null
  newTab?: boolean | null
  id?: string
}

interface HeaderCtaData {
  enabled?: boolean | null
  label?: string | null
  href?: string | null
  newTab?: boolean | null
  icon?: string | null
  variant?: string | null
}

interface HeaderData {
  navigation?: NavItemData[] | null
  cta?: HeaderCtaData | null
}

interface SettingsData {
  brand?: { name?: string | null, tagline?: string | null }
  contacts?: { phone?: string | null, whatsapp?: string | null, telegram?: string | null }
}

const props = defineProps<{ settings?: SettingsData }>()

const { data: headerData } = useHeader()
const hd = computed<HeaderData>(() => (headerData.value ?? {}) as HeaderData)

const { isAuthenticated } = useAuth()

const open = ref(false)
/* Тёмный лист меню (фон на весь экран, шапка поверх него) держится, пока
   пункты скрываются переходом: верни шапку в поток сразу — и её крем-текст
   на миг ляжет на светлый фон */
const menuOn = ref(false)
const route = useRoute()
const config = useRuntimeConfig()

function toggleMenu() {
  if (open.value) {
    open.value = false
    return
  }
  menuOn.value = true
  open.value = true
}

// Закрытие меню при клике на ссылку и по Escape
watch(() => route.fullPath, () => {
  open.value = false
  // Страница уходит — лист снимается сразу: раскладка и прокрутка к якорю
  // должны увидеть шапку на месте, в потоке
  menuOn.value = false
})
if (import.meta.client) {
  watch(open, (value) => {
    if (!value) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') open.value = false
    }
    document.addEventListener('keydown', onKey, { once: true })
  })

  // Открытое меню — лист на весь экран: страница под ним не прокручивается
  // (класс на <html>, правило — в стилях)
  watch(menuOn, (value) => {
    document.documentElement.classList.toggle('hd-lock', value)
  })

  // Бургер показан только до lg: если меню открыто, а экран стал шире,
  // закрыть его — крестик уже скрыт, закрыть нечем
  const desktop = window.matchMedia('(min-width: 1024px)')
  const onDesktop = () => {
    if (desktop.matches) open.value = false
  }
  desktop.addEventListener('change', onDesktop)

  onBeforeUnmount(() => {
    desktop.removeEventListener('change', onDesktop)
    document.documentElement.classList.remove('hd-lock')
  })
}

/* ---------- безопасное чтение полей CMS ---------- */
const str = (v: unknown, d: string) => (typeof v === 'string' && v.length > 0 ? v : d)
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)

// Якорные пункты прокручивают до блоков на главной; «О студии» и «Блог» — страницы
const DEFAULT_NAV: NavItemData[] = [
  { label: 'Услуги', href: '/#services-grid' },
  { label: 'Портфолио', href: '/#portfolio-grid' },
  { label: 'Процесс', href: '/#process-steps' },
  { label: 'О студии', href: '/about' },
  { label: 'Блог', href: '/blog' },
  { label: 'Контакты', href: '/#contact-form' },
]

const nav = computed<NavItemData[]>(() => {
  const items = (hd.value.navigation ?? []).filter(
    item => Boolean(item?.label && item?.href),
  ) as NavItemData[]
  return items.length > 0 ? items : DEFAULT_NAV
})

// Телефон из CMS не приходит: сначала контакты Settings, затем env-переменная
const phoneText = computed(
  () => str(props.settings?.contacts?.phone, '') || str(config.public.phone as string, ''),
)
const phoneHref = computed(() =>
  phoneText.value ? `tel:${phoneText.value.replace(/[^\d+]/g, '')}` : '',
)

// Авторизованным CTA ведёт в личный кабинет (админка Payload на /admin):
// перекрываем текст и ссылку из CMS, оформление и видимость — без изменений
const cta = computed(() => {
  const c = hd.value.cta ?? {}
  const authed = isAuthenticated.value
  return {
    enabled: bool(c.enabled, true),
    label: authed ? 'В личный кабинет' : str(c.label, 'Обсудить проект'),
    href: authed ? '/admin' : typeof c.href === 'string' && c.href ? c.href : '/contacts',
    newTab: bool(c.newTab, false),
    icon: str(c.icon, 'arrow-up-right'),
    variant: str(c.variant, 'accent'),
  }
})

const ctaClass = computed(() => {
  switch (cta.value.variant) {
    case 'dark':
      return 'hd-cta hd-cta--light'
    case 'outline':
      return 'hd-cta hd-cta--outline'
    default:
      return 'hd-cta'
  }
})

const ctaAttrs = computed(() =>
  cta.value.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {},
)

// Орб со стрелкой рендерится только для известных иконок; «Без иконки»
// (icon: 'none') убирает орб целиком, а не оставляет пустой кружок
const hasIcon = computed(
  () => cta.value.icon === 'arrow-up-right' || cta.value.icon === 'arrow-right',
)
</script>

<template>
  <header class="hd" :class="{ 'hd--menu': menuOn }">
    <div class="hd-container hd-inner">
      <!-- Лого -->
      <NuxtLink to="/" class="hd-brand">{{ props.settings?.brand?.name || 'idesignart' }}</NuxtLink>

      <!-- Десктоп-навигация: прижата вправо, к телефону и кнопке -->
      <nav class="hd-nav" aria-label="Основная навигация">
        <NuxtLink
          v-for="item in nav"
          :key="item.id ?? (item.href || '')"
          :to="item.href ?? ''"
          :target="item.newTab ? '_blank' : undefined"
          :rel="item.newTab ? 'noopener noreferrer' : undefined"
          class="hd-link"
          active-class="hd-link--active"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>

      <!-- Телефон + кнопка + бургер -->
      <div class="hd-actions">
        <a v-if="phoneHref" :href="phoneHref" class="hd-phone">{{ phoneText }}</a>

        <a
          v-if="cta.enabled"
          :href="cta.href"
          :class="[ctaClass, { 'hd-cta--no-icon': !hasIcon }]"
          v-bind="ctaAttrs"
        >
          <span>{{ cta.label }}</span>
          <span v-if="hasIcon" class="hd-cta-orb" aria-hidden="true">
            <svg
              v-if="cta.icon === 'arrow-up-right'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M7 17 17 7" />
              <path d="M8 7h9v9" />
            </svg>
            <svg
              v-else-if="cta.icon === 'arrow-right'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M4 12h16" />
              <path d="m13 5 7 7-7 7" />
            </svg>
          </span>
        </a>

        <button
          class="hd-burger"
          type="button"
          :aria-expanded="open"
          aria-label="Меню"
          @click="toggleMenu"
        >
          <UIcon :name="open ? 'i-lucide-x' : 'i-lucide-menu'" />
        </button>
      </div>
    </div>

    <!-- Мобильное меню: те же пункты из CMS. Пока пункты скрываются
         (leave-переход), тёмный лист под ними держится -->
    <Transition
      enter-active-class="transition duration-(--duration-base) ease-premium"
      enter-from-class="opacity-0 -translate-y-2"
      leave-active-class="transition duration-(--duration-fast) ease-premium"
      leave-to-class="opacity-0 -translate-y-2"
      @after-leave="menuOn = false"
    >
      <nav v-if="open" class="hd-mobile" aria-label="Мобильная навигация">
        <div class="hd-container hd-mobile-inner">
          <NuxtLink
            v-for="item in nav"
            :key="item.id ?? (item.href || '')"
            :to="item.href ?? ''"
            :target="item.newTab ? '_blank' : undefined"
            :rel="item.newTab ? 'noopener noreferrer' : undefined"
            class="hd-mobile-link"
          >
            {{ item.label }}
          </NuxtLink>
          <a v-if="phoneHref" :href="phoneHref" class="hd-mobile-link">{{ phoneText }}</a>
          <a
            v-if="cta.enabled"
            :href="cta.href"
            :class="ctaClass"
            class="hd-cta--mobile"
            v-bind="ctaAttrs"
          >
            <span>{{ cta.label }}</span>
            <span v-if="hasIcon" class="hd-cta-orb" aria-hidden="true">↗</span>
          </a>
        </div>
      </nav>
    </Transition>
  </header>
</template>

<style scoped>
.hd {
  position: relative;
  z-index: var(--z-header);
  /* Общая высота шапки (включая нижнюю линию) = --header-height (tokens.css):
     эту же величину из вьюпорта вычитают блоки первого экрана */
  height: var(--header-height);
  box-sizing: border-box;
  background-color: var(--color-canvas);
  border-bottom: 1px solid var(--color-line);
  /* Краски шапки: тёмный текст на креме. Поверх фото-hero пара
     переворачивается (правило ниже). --hd-bg — цвет «под текстом»: им
     красится стрелка в орбе кнопки outline */
  --hd-ink: var(--color-ink);
  --hd-bg: var(--color-canvas);
  --hd-ink-muted: var(--color-ink-muted);
  color: var(--hd-ink);
  font-family: var(--font-sans);
}

/* Поверх первого экрана — как на референсе primedecor. Когда первый блок
   страницы — hero с фото-фоном (PageSections помечает первый блок
   data-first, HeroSection ставит .hero--photo), шапка выходит из потока
   и ложится на hero: прозрачная, без нижней линии, текст — кремовый. Hero
   в этом случае занимает весь вьюпорт (HeroSection.vue). Относится
   к .app-shell — корню layouts/default.vue */
:global(.app-shell:has([data-first] > .hero--photo) .hd) {
  position: absolute;
  inset-inline: 0;
  top: 0;
  background-color: transparent;
  border-bottom-color: transparent;
  --hd-ink: #fdfaf3; /* крем-текст на фото — как --h-onphoto у hero */
  --hd-bg: var(--color-ink);
  --hd-ink-muted: color-mix(in srgb, #fdfaf3 80%, transparent);
}

.hd-container {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: clamp(1rem, 4vw, 4rem);
}

.hd-inner {
  display: flex;
  align-items: center;
  gap: 1rem;
  height: calc(var(--header-height) - 1px); /* минус нижняя линия шапки */
}

.hd-brand {
  flex-shrink: 0;
  font-size: 1.375rem; /* 22px */
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--hd-ink);
  text-decoration: none;
}

.hd-nav {
  display: none;
  align-items: center;
  gap: 2rem;
  /* Пункты — у правого края, рядом с телефоном и кнопкой: всё свободное
     место остаётся между ними и брендом */
  margin-left: auto;
}

.hd-link {
  position: relative;
  font-size: 1.0625rem; /* 17px */
  color: var(--hd-ink-muted);
  text-decoration: none;
  transition: color var(--duration-base) var(--ease-premium);
}

.hd-link::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: -6px;
  width: 100%;
  height: 1px;
  background-color: var(--hd-ink);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--duration-base) var(--ease-premium);
}

.hd-link:hover,
.hd-link--active {
  color: var(--hd-ink);
}

.hd-link:hover::after {
  transform: scaleX(1);
}

.hd-link--active {
  color: var(--hd-ink);
}

.hd-link:focus-visible {
  outline: 2px solid var(--hd-ink);
  outline-offset: 2px;
}

.hd-actions {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  /* До lg навигации нет: телефон, кнопка и бургер прижаты вправо сами.
     На lg их прижимает навигация (правило в media ниже) */
  margin-left: auto;
}

.hd-phone {
  display: none;
  font-size: 0.9375rem; /* 15px */
  color: var(--hd-ink-muted);
  text-decoration: none;
  transition: color var(--duration-base) var(--ease-premium);
}

.hd-phone:hover {
  color: var(--hd-ink);
}

/* Кнопка действия — пилюля со стрелкой-орбом («Order Now» ayocin) */
.hd-cta {
  display: none;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  min-height: 3rem;
  padding: 0.25rem 0.25rem 0.25rem 1.375rem;
  border-radius: var(--radius-pill);
  background-color: var(--color-accent);
  color: var(--color-accent-contrast);
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  transition: background-color var(--duration-base) var(--ease-premium),
    transform var(--duration-fast) var(--ease-premium);
}

.hd-cta-orb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 50%;
  background-color: var(--color-canvas);
  color: var(--color-ink);
  font-size: 0.875rem;
  flex-shrink: 0;
}

.hd-cta svg {
  width: 0.8125rem;
  height: 0.8125rem;
  transition: transform var(--duration-base) var(--ease-premium);
}

.hd-cta:hover svg {
  transform: translate(2px, -2px);
}

/* Вариант dark: светлая пилюля */
.hd-cta--light {
  background-color: var(--color-canvas);
  color: var(--color-ink);
}
.hd-cta--light .hd-cta-orb {
  background-color: var(--color-ink);
  color: var(--color-canvas);
}

/* Вариант outline: прозрачная с hairline. Цвет — как у текста шапки:
   поверх фото и линия, и текст кремовые */
.hd-cta--outline {
  background-color: transparent;
  color: var(--hd-ink);
  border: 1px solid color-mix(in srgb, var(--hd-ink) 40%, transparent);
}
.hd-cta--outline .hd-cta-orb {
  background-color: var(--hd-ink);
  color: var(--hd-bg);
}

.hd-cta:focus-visible {
  outline: 2px solid var(--hd-ink);
  outline-offset: 2px;
}

/* Без иконки: орб не рендерится, паддинг симметричный */
.hd-cta--no-icon {
  padding-inline: 1.375rem;
}

.hd-burger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border: none;
  background: transparent;
  color: var(--hd-ink);
  font-size: 1.375rem;
  cursor: pointer;
}

.hd-burger:focus-visible {
  outline: 2px solid var(--hd-ink);
  outline-offset: 2px;
}

@media (min-width: 768px) {
  .hd-cta {
    display: inline-flex;
  }
}

@media (min-width: 1024px) {
  .hd-nav {
    display: flex;
    /* На lg пункты по 17px занимают почти всю строку шапки: на 1024px со стандартными
       2rem между ними запас нулевой. Здесь промежутки уже, до xl */
    gap: 1.5rem;
  }

  /* Между последним пунктом и кнопкой (на xl — и телефоном) — как между
     пунктами на xl (1rem — промежуток .hd-inner) */
  .hd-actions {
    margin-left: 1rem;
  }

  .hd-burger {
    display: none;
  }
}

@media (min-width: 1280px) {
  .hd-nav {
    gap: 2rem;
  }

  /* Телефон — только с xl: на lg вместе с ним правая группа (пункты,
     телефон, кнопка) не помещается и рвётся на строки */
  .hd-phone {
    display: inline;
  }
}

/* =========================================================
 * Открытое меню (бургер показан до lg): шапка и меню — один
 * тёмный лист на весь вьюпорт
 * ========================================================= */
/* Лист — ::before шапки: позиционируется относительно вьюпорта, поэтому
   закрашивает и полосу шапки, и меню под ней одним градиентом, без шва.
   Фон — как у главы «Портфолио» (PortfolioShowcase.vue): эспрессо,
   бронзовый свет из правого верхнего угла, зерно. Ставится мгновенно —
   под ним скрыт сдвиг страницы, когда шапка выходит из потока; гаснет
   уже плавно */
.hd::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.025'/%3E%3C/svg%3E"),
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
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--duration-base) var(--ease-premium);
}

/* Шапка встаёт наверху листа, по нему — как по фото-hero: прозрачная,
   с кремовым текстом (бренд, крестик) */
.hd--menu {
  position: fixed;
  inset: 0 0 auto;
  background-color: transparent;
  border-bottom-color: transparent;
  --hd-ink: #fdfaf3;
  --hd-bg: var(--color-espresso);
  --hd-ink-muted: color-mix(in srgb, #fdfaf3 80%, transparent);
}

.hd--menu::before {
  opacity: 1;
  transition: none;
}

/* На главной шапка лежит на фото абсолютной (правило выше и
   специфичнее) — открытое меню фиксирует её так же, как на остальных
   страницах */
:global(.app-shell:has([data-first] > .hero--photo) .hd--menu) {
  position: fixed;
  inset: 0 0 auto;
}

/* Открытое меню: тёмная пилюля accent слилась бы с листом — кнопка, как
   шапка, переводится на крем. Вариант outline расписан через --hd-*, светлый
   и так светлый */
.hd--menu .hd-cta:not(.hd-cta--outline) {
  background-color: var(--color-canvas);
  color: var(--color-ink);
}
.hd--menu .hd-cta:not(.hd-cta--outline) .hd-cta-orb {
  background-color: var(--color-ink);
  color: var(--color-canvas);
}

/* Страница под открытым меню не прокручивается (класс на <html> ставит скрипт) */
:global(html.hd-lock) {
  overflow: hidden;
}

/* Мобильное меню — лист под шапкой до низа экрана; фон — тёмная подложка
   шапки, своя заливка не нужна. Шапка фиксированной высоты (--header-height):
   меню выпадает за её блок. Прокручивается само, и прокрутка не уходит
   на страницу под ним: 36px пунктов на маленьком телефоне выше экрана */
.hd-mobile {
  position: fixed;
  inset: var(--header-height) 0 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* Полоса прокрутки — узкая, полупрозрачно-кремовая: системная светлая
     на узком окне десктопа резала бы тёмный лист */
  scrollbar-width: thin;
  scrollbar-color: rgba(246, 241, 231, 0.3) transparent;
  border-top: 1px solid rgba(246, 241, 231, 0.16);
  --hd-ink: #fdfaf3;
  --hd-bg: var(--color-espresso);
  --hd-ink-muted: color-mix(in srgb, #fdfaf3 80%, transparent);
  color: var(--hd-ink);
}

.hd-mobile-inner {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  padding-block: 1rem;
}

.hd-mobile-link {
  width: 100%;
  padding: 0.625rem 1rem;
  border-radius: var(--radius-md);
  /* 36px — задано для самого маленького экрана (320×568): при таком кегле
     и строке 63px все шесть пунктов вместе с кнопкой помещаются на нём
     в высоту */
  font-size: 2.25rem; /* 36px */
  line-height: 1.2;
  color: var(--hd-ink-muted);
  text-decoration: none;
  transition: background-color var(--duration-base) var(--ease-premium), color var(--duration-base) var(--ease-premium);
}

.hd-mobile-link:hover {
  color: var(--hd-ink);
  background-color: color-mix(in srgb, var(--hd-ink) 8%, transparent);
}

.hd-cta--mobile {
  display: inline-flex;
  width: 100%;
  justify-content: space-between;
  margin-top: 0.5rem;
}
</style>
