import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({

  modules: [
    // Генерирует .nuxt/eslint.config.mjs — от него наследуется eslint.config.mjs
    // в корне приложения. Без модуля pnpm lint падает: ESLint не находит конфиг
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxtjs/sitemap',
    '@nuxtjs/robots',
    'nuxt-schema-org',
  ],

  devtools: { enabled: true },

  // ===== App =====
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      // has-js: CSS scroll-reveal скрывает data-reveal только при JS
      // (класс ставится до первого рендера — без мигания контента)
      script: [
        { innerHTML: 'document.documentElement.classList.add(\'has-js\')' },
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        // Шрифты с кириллицей: Inter — основной sans сайта и дефолт hero,
        // Manrope — альтернатива из настроек оформления hero (§08 спеки)
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Manrope:wght@200..800&display=swap',
        },
      ],
    },
    pageTransition: { name: 'page', mode: 'out-in' },
  },

  // ===== Tailwind v4 через Vite-плагин =====
  css: ['~/assets/css/main.css'],

  // ===== SEO =====
  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
    name: 'idesignart',
  },

  // ===== Цветовая схема (Nuxt UI) =====
  colorMode: {
    preference: 'light',
    fallback: 'light',
  },

  // ===== Runtime config =====
  // payloadProxyTarget — куда server/middleware/payload-proxy.ts проксирует
  // пути Payload (пустая строка отключает прокси).
  runtimeConfig: {
    payloadProxyTarget: process.env.PAYLOAD_PROXY_TARGET || 'http://localhost:3001',
    public: {
      // Same-origin: в dev Payload-пути проксируются через этот же сервер
      payloadApiUrl: process.env.NUXT_PUBLIC_PAYLOAD_API_URL || 'http://localhost:3000',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      gaId: process.env.NUXT_PUBLIC_GA_ID || '',
      yandexMetrikaId: process.env.NUXT_PUBLIC_YANDEX_METRIKA_ID || '',
      plausibleDomain: process.env.NUXT_PUBLIC_PLAUSIBLE_DOMAIN || '',
      whatsapp: process.env.NUXT_PUBLIC_WHATSAPP || '',
      telegram: process.env.NUXT_PUBLIC_TELEGRAM || '',
      phone: process.env.NUXT_PUBLIC_PHONE || '',
      email: process.env.NUXT_PUBLIC_EMAIL || 'hello@idesignart.com',
    },
  },

  // ===== Редиректы =====
  // Страница /portfolio (список всех проектов) убрана — портфолио живёт
  // секцией на главной. URL был в sitemap и во внутренних ссылках, поэтому
  // старые адреса (поиск, закладки) ведут на эту секцию. Правило точное:
  // страницы кейсов /portfolio/[slug] не затрагивает.
  routeRules: {
    '/portfolio': {
      redirect: { to: '/#portfolio-grid', statusCode: 301 },
    },
  },

  // ===== Совместимость =====
  future: {
    compatibilityVersion: 4,
  },
  compatibilityDate: '2025-01-01',

  // ===== Экспериментальные / nitro =====
  nitro: {
    compressPublicAssets: true,
    experimental: {
      // crossws: чтобы server/routes/_next/webpack-hmr.ts обслуживал
      // WebSocket-апгрейд HMR-админки Payload (без этого апгрейд уходит
      // в http-прокси, рвётся и роняет dev-сервер — см. комментарий там).
      websocket: true,
    },
    prerender: {
      // Статичных маршрутов нет — все динамические из Payload.
      // Можно добавить crawlLinks для SSG.
      crawlLinks: false,
    },
  },

  // ===== Vite =====
  vite: {
    plugins: [tailwindcss()], // Tailwind v4
    // zod (useLeadForm) без пребандла Vite подхватывает в рантайме при первом
    // заходе на страницу с формой и делает одноразовый reload страницы
    optimizeDeps: { include: ['zod'] },
  },

  // ===== TypeScript =====
  typescript: {
    strict: true,
    typeCheck: false, // включать через pnpm typecheck
    // Сгенерированные типы Payload лежат в shared/types/payload.ts
    // и импортируются через нативный алиас #shared/types/payload
  },

  // ===== ESLint =====
  // Стандартный stylistic-набор модуля @nuxt/eslint (@stylistic/* + форматирование
  // шаблонов Vue, порядок импортов): отступы, кавычки, пробелы в конце строк
  // подчёркиваются и чинятся на сохранении. Исключения под стиль проекта
  // (компактные шаблоны) — в eslint.config.mjs
  eslint: {
    config: {
      stylistic: true,
    },
  },

  // ===== Роутинг /admin, /api и прочих путей Payload =====
  // Админка и API same-origin на любом окружении: в dev их проксирует
  // server/middleware/payload-proxy.ts на админ-сервер (:3001), в проде —
  // Caddy (@payload matcher) на контейнер admin. Отдельных редиректов
  // здесь быть не должно (см. коммит 918121a про self-redirect loop).

  // ===== Изображения =====
  image: {
    // Payload отдаёт /media/* — используем <NuxtImg> и <NuxtPicture>
    format: ['webp', 'avif'],
    quality: 82,
    screens: {
      'xs': 320,
      'sm': 640,
      'md': 768,
      'lg': 1024,
      'xl': 1280,
      'xxl': 1536,
      '2xl': 1920,
      '3xl': 2400,
    },
    domains: [process.env.NUXT_PUBLIC_PAYLOAD_API_URL || 'localhost:3000'],
  },

  // ===== SEO: sitemap и robots =====
  robots: {
    // По умолчанию разрешаем, точные правила — в robots.config
    allow: '/',
  },
  sitemap: {
    // Динамические маршруты подтягиваются из sources
    sources: ['/api/__sitemap__/urls'],
  },
})
