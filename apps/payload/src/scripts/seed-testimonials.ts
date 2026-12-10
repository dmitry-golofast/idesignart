/**
 * Блок «Отзывы» (testimonials) на главную (slug=home): после «Как мы
 * работаем» — как на референсе (primedecor.framer.website), где отзывы
 * идут следом за процессом. Три демо-отзыва — из первичного сида
 * (seed-portfolio.ts), с оценкой 5 и фото проектов из библиотеки media.
 *
 * Идемпотентен: блок, который уже есть на странице, не дублирует и не
 * трогает. Прежние блоки страницы переносятся как есть (со своими id).
 *
 * Запуск (нужен запущенный postgres):
 *   pnpm --filter payload exec payload run ./src/scripts/seed-testimonials.ts
 */
import { getPayload } from 'payload'
import payloadConfig from '../payload.config'

type Section = Record<string, unknown>

interface SeedItem {
  quote: string
  author: string
  role: string
  /** Файл в библиотеке media (портрет клиента или фото проекта) */
  photo?: string
}

const ITEMS: SeedItem[] = [
  {
    quote:
      'Визуализация настолько точная, что квартира совпала с рендерами один в один. Продали объект на этапе ремонта.',
    author: 'Анна и Игорь',
    role: 'Квартира 84 м²',
    photo: 'd1aa0bc4-eedf-4a07-8944-f3b0baf104b8.webp',
  },
  {
    quote:
      'Смета не выросла ни на рубль — всё зафиксировали в документации. Надзор снял с нас все вопросы со строителями.',
    author: 'Дмитрий К.',
    role: 'Дом 210 м²',
    photo: '6607a9cb-ce44-40cf-9c43-3c5d8cff977c.webp',
  },
  {
    quote:
      'Шоурум после редизайна стал главным «продающим» элементом: трафик и средний чек выросли заметно.',
    author: 'Мария В.',
    role: 'Шоурум мебели, 280 м²',
    photo: '50710146-6700-4bbf-856a-3e22301b6d09.webp',
  },
]

/** Фото из библиотеки по имени файла; нет файла — отзыв без фото */
async function photoId(
  payload: Awaited<ReturnType<typeof getPayload>>,
  filename?: string,
): Promise<number | undefined> {
  if (!filename) return undefined
  const { docs } = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    depth: 0,
  })
  return docs[0] ? (docs[0].id as number) : undefined
}

async function main() {
  console.log('[seed-testimonials] старт')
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
    payload.logger.warn('[seed-testimonials] страницы home нет — создавать её скрипт не умеет')
    return
  }

  const sections = [...(page.sections ?? [])] as Section[]
  if (sections.some(s => s.blockType === 'testimonials')) {
    payload.logger.info('[seed-testimonials] блок уже на главной — не трогаем')
    return
  }

  const items = []
  for (const item of ITEMS) {
    const photo = await photoId(payload, item.photo)
    if (!photo) payload.logger.warn(`[seed-testimonials] фото не найдено: ${item.photo}`)
    items.push({ quote: item.quote, author: item.author, role: item.role, rating: 5, photo: photo ?? null })
  }

  // Место — сразу за «Как мы работаем»; нет его — перед «Брендами», нет и
  // их — в конец страницы
  const afterProcess = sections.findIndex(s => s.blockType === 'process-steps')
  const beforeBrands = sections.findIndex(s => s.blockType === 'brand-wall')
  const at = afterProcess !== -1 ? afterProcess + 1 : beforeBrands !== -1 ? beforeBrands : sections.length
  sections.splice(at, 0, {
    blockType: 'testimonials',
    eyebrow: 'Отзывы клиентов',
    title: 'Что говорят клиенты',
    items,
  })

  const asDraft = page._status === 'draft'
  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { sections },
    draft: asDraft,
  })
  payload.logger.info(
    `[seed-testimonials] добавлен на главную: testimonials (позиция ${at + 1} из ${sections.length}${asDraft ? ', в черновик — страница не опубликована' : ''})`,
  )
  payload.logger.info('✅ Блок «Отзывы» на главной')
}

await main().catch((err) => {
  console.error('Ошибка seed-testimonials:', err)
  process.exit(1)
})
