/**
 * Блоки «О нас — лента» (about-ribbon) и «Достижения» (achievements) на
 * главную страницу (slug=home): следом за «Как мы работаем», перед формой
 * заявки. Кадры ленты не выбираются — она собирается из обложек избранных
 * проектов; показатели достижений — стартовый набор, заменяется в админке.
 *
 * Идемпотентен: блок, который уже есть на странице, не дублирует и не
 * трогает. Прежние блоки страницы переносятся как есть (со своими id).
 *
 * Запуск (нужен запущенный postgres):
 *   pnpm --filter payload exec payload run ./src/scripts/seed-about-ribbon.ts
 */
import { getPayload } from 'payload'
import payloadConfig from '../payload.config'

type Section = Record<string, unknown>

const ABOUT_RIBBON: Section = {
  blockType: 'about-ribbon',
  title: 'О нас',
  description:
    'Сначала слушаем — потом рисуем. Изучаем сценарии дня, соединяем эстетику с функциональностью и доводим каждый интерьер до последнего выключателя.',
  cta: {
    enabled: true,
    label: 'Больше о студии',
    href: '/about',
    newTab: false,
    icon: 'arrow-up-right',
    variant: 'accent',
  },
  items: [],
  limit: 8,
}

const ACHIEVEMENTS: Section = {
  blockType: 'achievements',
  items: [
    { value: 10, unit: 'лет', label: 'практики в дизайне интерьеров' },
    { value: 120, suffix: '+', unit: 'проектов', label: 'от концепции до реализации' },
    { value: 98, suffix: '%', unit: 'клиентов', label: 'рекомендуют нас близким' },
    { value: 23, unit: 'наград', label: 'публикации и премии в дизайне' },
  ],
}

async function main() {
  console.log('[seed-about-ribbon] старт')
  const payload = await getPayload({ config: payloadConfig })

  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1,
    depth: 0,
  })
  const page = docs[0]
  if (!page) {
    payload.logger.warn('[seed-about-ribbon] страницы home нет — создавать её скрипт не умеет')
    return
  }

  const sections = [...(page.sections ?? [])] as Section[]
  const missing = [ABOUT_RIBBON, ACHIEVEMENTS].filter(
    block => !sections.some(s => s.blockType === block.blockType),
  )
  if (!missing.length) {
    payload.logger.info('[seed-about-ribbon] блоки уже на главной — не трогаем')
    return
  }

  // Место — сразу после «Как мы работаем»; нет его — перед формой заявки;
  // нет и её — в конец страницы
  const after = sections.findIndex(s => s.blockType === 'process-steps')
  const beforeForm = sections.findIndex(s => s.blockType === 'contact-form')
  const at = after !== -1 ? after + 1 : beforeForm !== -1 ? beforeForm : sections.length
  sections.splice(at, 0, ...missing)

  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { sections },
  })
  payload.logger.info(
    `[seed-about-ribbon] добавлено на главную: ${missing.map(b => b.blockType).join(', ')} (позиция ${at + 1} из ${sections.length})`,
  )
  payload.logger.info('✅ Блоки «О нас» и «Достижения» на главной')
}

await main().catch((err) => {
  console.error('Ошибка seed-about-ribbon:', err)
  process.exit(1)
})
