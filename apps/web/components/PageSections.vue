<script setup lang="ts">
/**
 * PageSections — рендерит массив блоков страницы из Payload.
 * Мапит blockType (slug блока из Payload) на Vue-компонент.
 *
 * resolveComponent обязателен — <component :is="'StringName'"> не работает
 * в SSR без явного резолва.
 */

interface PageSection {
  id?: string | null
  blockType: string
  [key: string]: any
}

const props = defineProps<{
  sections: PageSection[]
}>()

// Блоки с собственным верхним отступом (полноэкранные блоки и форма заявки).
// При хеш-навигации их не нужно дополнительно опускать — иначе блок встаёт
// на scroll-mt ниже верха экрана, и его низ уходит за экран
const HEADER_PADDED_BLOCKS = new Set([
  'services-grid',
  'portfolio-grid',
  'process-steps',
  'about-ribbon',
  'contact-form',
])

/** Фото у формы заявки — первый проект ручного выбора «Наших работ»:
 *  редактор управляет им из блока портфолио, отдельного поля у формы нет.
 *  Без витрины на странице (или если проект не входит в featured-выборку)
 *  форма берёт первый featured-проект */
function leadProject(s: PageSection): number | undefined {
  if (s.blockType !== 'contact-form') return undefined
  const portfolio = props.sections.find(x => x.blockType === 'portfolio-grid')
  const first = Array.isArray(portfolio?.projects) ? portfolio.projects[0] : undefined
  if (typeof first === 'number') return first
  return first && typeof first === 'object' && typeof first.id === 'number'
    ? first.id
    : undefined
}

// Резолвим компоненты один раз (Nuxt auto-import)
// Имена соответствуют структуре: components/blocks/HeroSection.vue → BlocksHeroSection
const HeroSection = resolveComponent('BlocksHeroSection')
const AboutHero = resolveComponent('BlocksAboutHero')
const ServicesGrid = resolveComponent('BlocksServicesGrid')
const PortfolioShowcase = resolveComponent('BlocksPortfolioShowcase')
const ProcessSteps = resolveComponent('BlocksProcessSteps')
const AboutRibbon = resolveComponent('BlocksAboutRibbon')
const Achievements = resolveComponent('BlocksAchievements')
const BrandWall = resolveComponent('BlocksBrandWall')
const TestimonialsSection = resolveComponent('BlocksTestimonialsSection')
const ContentSection = resolveComponent('BlocksContentSection')
const CtaBanner = resolveComponent('BlocksCtaBanner')
const ContactForm = resolveComponent('BlocksContactForm')

const blockMap: Record<string, any> = {
  'hero': HeroSection,
  'about-hero': AboutHero,
  'services-grid': ServicesGrid,
  'portfolio-grid': PortfolioShowcase,
  'process-steps': ProcessSteps,
  'about-ribbon': AboutRibbon,
  'achievements': Achievements,
  'brand-wall': BrandWall,
  'testimonials': TestimonialsSection,
  'content': ContentSection,
  'cta-banner': CtaBanner,
  'contact-form': ContactForm,
}

const isDev = import.meta.dev
</script>

<template>
  <!-- Каждому блоку — якорь по blockType (#portfolio-grid, #contact-form, …);
       scroll-mt — небольшой отступ при хеш-навигации, чтобы заголовок блока
       не лип к верху экрана (шапка не sticky — компенсировать нечего). Блокам
       с собственным верхним отступом он не нужен (HEADER_PADDED_BLOCKS).
       data-first на первом блоке — признак для шапки и hero: если первый
       блок — hero с фото, шапка ложится поверх него (AppHeader, HeroSection) -->
  <div
    v-for="(section, i) in sections"
    :id="section.blockType"
    :key="section.id ?? `${section.blockType}-${i}`"
    :data-first="i === 0 || undefined"
    :class="HEADER_PADDED_BLOCKS.has(section.blockType) ? 'scroll-mt-0' : 'scroll-mt-5'"
  >
    <component
      :is="blockMap[section.blockType]"
      v-bind="section"
      :lead-project="leadProject(section)"
    />
    <!-- Dev-предупреждение для неизвестного блока -->
    <div
      v-if="!blockMap[section.blockType] && isDev"
      class="container-app py-8 text-center text-error"
    >
      ⚠️ Неизвестный блок: «{{ section.blockType }}»
    </div>
  </div>
</template>
