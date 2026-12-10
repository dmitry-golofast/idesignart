/**
 * Блок «Бренды — бегущая стена» (brand-wall) на главную (slug=home): сразу за
 * hero — полоса логотипов как социальное доказательство (§3.2
 * REFERENCES_AND_STRATEGY). Логотипы не выбираются: показывается базовый набор
 * популярных брендов из компонента BrandWall.vue.
 *
 * Идемпотентен: блок, который уже есть на странице, не дублирует и не трогает.
 * Прежние блоки страницы переносятся как есть (со своими id).
 *
 * Запуск (нужен запущенный postgres):
 *   pnpm --filter payload exec payload run ./src/scripts/seed-brand-wall.ts
 */
import { getPayload } from 'payload'
import payloadConfig from '../payload.config'

type Section = Record<string, unknown>

const BRAND_WALL: Section = {
  blockType: 'brand-wall',
  title: 'Бренды, с которыми мы работаем',
  rows: 3,
  items: [],
}

async function main() {
  console.log('[seed-brand-wall] старт')
  const payload = await getPayload({ config: payloadConfig })

  // draft: true — берём и черновик, если он новее публикации: блок не должен
  // опубликовать чужие незавершённые правки
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1,
    depth: 0,
    draft: true,
  })
  const page = docs[0]
  if (!page) {
    payload.logger.warn('[seed-brand-wall] страницы home нет — создавать её скрипт не умеет')
    return
  }

  const sections = [...(page.sections ?? [])] as Section[]
  if (sections.some(s => s.blockType === 'brand-wall')) {
    payload.logger.info('[seed-brand-wall] блок уже на главной — не трогаем')
    return
  }

  // Место — сразу за hero; нет его — в начало страницы
  const afterHero = sections.findIndex(s => s.blockType === 'hero')
  const at = afterHero !== -1 ? afterHero + 1 : 0
  sections.splice(at, 0, BRAND_WALL)

  const asDraft = page._status === 'draft'
  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { sections },
    draft: asDraft,
  })
  payload.logger.info(
    `[seed-brand-wall] добавлен на главную: brand-wall (позиция ${at + 1} из ${sections.length}${asDraft ? ', в черновик — страница не опубликована' : ''})`,
  )
  payload.logger.info('✅ Блок «Бренды» на главной')
}

await main().catch((err) => {
  console.error('Ошибка seed-brand-wall:', err)
  process.exit(1)
})
