/**
 * Демо-наполнение посадочных страниц услуг (/services/[slug]) — под дизайн
 * страницы по референсу (primedecor.framer.website, страница проекта):
 * описание из двух блоков («Обзор», «Наше решение») в две колонки,
 * коллекция картинок с заголовком и «Другие проекты».
 *
 * Ничего не перезаписывает: поле заполняется, только если оно пустое. Фото
 * берутся из библиотеки media по имени файла; нет файла — картинка
 * пропускается. Цены не проставляет: смета «Стоимость» заполняется в админке.
 *
 * Идемпотентен. Запуск (нужен запущенный postgres):
 *   pnpm --filter payload exec payload run ./src/scripts/seed-service-pages.ts
 */
import { getPayload } from 'payload'
import payloadConfig from '../payload.config'

type Node = Record<string, unknown>

/** Два блока описания услуги — поля группы story */
type StoryKey = 'overview' | 'solution'

interface SeedService {
  slug: string
  /** Подзаголовок в хиро */
  sub?: string
  /** Фото в хиро (файл в библиотеке media) */
  hero?: string
  /** Описание услуги: текст блоков в узлах Lexical */
  story?: Partial<Record<StoryKey, Node[]>>
  /** Коллекция картинок с заголовком */
  gallery?: { photo: string; caption?: string }[]
  /** «Другие проекты» — slug проектов */
  projects?: string[]
}

/* ---------- Lexical (форматированный текст Payload) ---------- */
/* format: 1 — жирный */
const text = (t: string, format = 0): Node => ({ type: 'text', format, text: t })
const p = (t: string): Node => ({ type: 'paragraph', children: [text(t)] })
/** Пункт списка: жирный заголовок и пояснение, если оно есть */
const li = (title: string, note?: string): Node => {
  const children = note ? [text(title, 1), text(` — ${note}`)] : [text(title)]
  return { type: 'listitem', children: [{ type: 'paragraph', children }] }
}
const ul = (items: Node[]): Node => ({ type: 'list', listType: 'bullet', children: items })
const rich = (...children: Node[]) => ({
  root: { type: 'root', direction: null, format: '', indent: 0, version: 1, children },
})

const SERVICES: SeedService[] = [
  {
    slug: 'apartment-design',
    sub: 'Продуманный интерьер под вашу семью: от планировки до комплектации — с точной сметой и чертежами для бригады.',
    story: {
      overview: [
        p('Дизайн-проект — это не набор красивых картинок, а инструкция, по которой квартира получается именно такой, как вы задумали, — и в ту сумму, на которую рассчитывали.'),
      ],
      solution: [
        p('Сначала разбираемся, как вы живёте: кто, когда и что делает дома. Планировка всегда начинается с привычек, а не с мебели. Затем подбираем стиль и палитру, собираем визуализации и только после вашего согласия выпускаем чертежи.'),
      ],
    },
    gallery: [
      { photo: 'stats-sketch-living-1.webp', caption: 'Скетч гостиной' },
      { photo: 'stats-sketch-plan-1.webp', caption: 'Планировка' },
      { photo: 'stats-sketch-chair-1.webp', caption: 'Скетч кресла' },
      { photo: 'stats-sketch-dining-1.webp', caption: 'Обеденная зона' },
      { photo: 'quick-sale-apartments.webp', caption: '3D-набросок' },
      { photo: 'd1aa0bc4-eedf-4a07-8944-f3b0baf104b8.webp', caption: 'Визуализация гостиной' },
    ],
    projects: ['kvartira-na-patriarshih', 'kvartira-v-hamovnikah'],
  },
  {
    slug: '3d-visualization',
    hero: '50710146-6700-4bbf-856a-3e22301b6d09.webp',
    sub: 'Фотореалистичные визуализации интерьера и экстерьера — для продажи, согласования с заказчиком или старта ремонта.',
    story: {
      overview: [
        p('Визуализация отвечает на вопрос «как это будет выглядеть на самом деле» — до того, как куплен первый материал.'),
      ],
      solution: [
        p('Работаем по чертежам, планам или эскизам: от вас нужны планировка, пара референсов и список материалов, если он уже есть. Если референсов нет — подберём палитру и фактуры сами и согласуем с вами до начала рендера. Моделирование занимает 3–5 дней, материалы и свет — ещё 2–3, рендер и постобработка — два дня.'),
      ],
    },
    gallery: [
      { photo: 'd1aa0bc4-eedf-4a07-8944-f3b0baf104b8.webp', caption: 'Визуализация гостиной' },
      { photo: 'quick-sale-apartments.webp', caption: '3D-набросок' },
      { photo: '50710146-6700-4bbf-856a-3e22301b6d09.webp', caption: 'Гостиная с видом на город' },
      { photo: '6607a9cb-ce44-40cf-9c43-3c5d8cff977c.webp', caption: 'Загородный дом на закате' },
    ],
    projects: ['dom-v-zhukovke', 'ofis-it-kompanii'],
  },
  {
    slug: 'space-planning',
    hero: 'stats-sketch-plan-1.webp',
    sub: 'Стены, мебель и свет — на своих местах до начала ремонта. Планировка, которая работает на ваши сценарии жизни.',
    story: {
      overview: [
        p('Планировочное решение — фундамент проекта. Ошибиться в цвете стен легко исправить, ошибиться в стенах — уже нет.'),
      ],
      solution: [
        p('Начинаем с интервью: кто живёт в квартире, что любит, где работает и как отдыхает. Каждый вариант планировки собираем вокруг этих сценариев — и честно показываем плюсы и минусы всех трёх.'),
      ],
    },
    gallery: [
      { photo: 'stats-sketch-plan-1.webp', caption: 'Планировка квартиры' },
      { photo: 'extensive-experience-design.webp', caption: 'Рабочая документация' },
      { photo: 'stats-sketch-living-1.webp', caption: 'Скетч гостиной' },
      { photo: 'stats-sketch-dining-1.webp', caption: 'Обеденная зона' },
    ],
    projects: ['kvartira-na-patriarshih', 'kvartira-v-hamovnikah'],
  },
  {
    slug: 'author-supervision',
    hero: '6607a9cb-ce44-40cf-9c43-3c5d8cff977c.webp',
    sub: 'Дизайнер регулярно на объекте: бригада строит по проекту, а смета не растёт «по ходу дела».',
    story: {
      overview: [
        p('Надзор — это когда за соответствие проекту отвечает дизайнер, а не прораб «на глаз» и не вы в выходные.'),
      ],
      solution: [
        ul([
          li('Проверяем разметку до возведения перегородок'),
          li('Согласуем замены материалов до закупки'),
          li('Контролируем посадку света и мебели по чертежам'),
          li('Фиксируем отклонения и следим за исправлением'),
        ]),
      ],
    },
    gallery: [
      { photo: '6607a9cb-ce44-40cf-9c43-3c5d8cff977c.webp', caption: 'Загородный дом' },
      { photo: 'hero-panorama.webp', caption: 'Гостиная' },
      { photo: 'photo_2026-04-27_17-33-5.webp', caption: 'Гостиная: детали' },
      { photo: 'd1aa0bc4-eedf-4a07-8944-f3b0baf104b8.webp', caption: 'Визуализация гостиной' },
    ],
    projects: ['dom-v-zhukovke'],
  },
  {
    slug: 'office-design',
    sub: 'Офис, в котором удобно работать и приятно встречать гостей: планировка, визуализации и рабочая документация под ключ.',
    story: {
      overview: [
        p('Проект офиса начинается не с мебели, а с того, как устроена ваша компания: кто с кем общается, где проходят встречи и что нужно для концентрации.'),
      ],
      solution: [
        p('Сначала разбираем структуру команды: отделы, встречи, режим работы. Затем раскладываем зоны — открытые места, тихие комнаты, переговорные и кухню — и проверяем сценарии на плане, прежде чем что-либо покупать.'),
      ],
    },
    gallery: [
      { photo: 'XXXL.webp', caption: 'Открытое пространство' },
      { photo: '45873b3f-a1c1-44db-859d-efd98c3cc7bb.webp', caption: 'Приёмная' },
      { photo: '50710146-6700-4bbf-856a-3e22301b6d09.webp', caption: 'Переговорная' },
    ],
  },
]

type Payload = Awaited<ReturnType<typeof getPayload>>

/** Названия блоков — для журнала */
const BLOCK_NAMES: Record<StoryKey, string> = {
  overview: 'обзор',
  solution: 'решение',
}

/** id файла в библиотеке media (по имени файла) */
async function mediaId(payload: Payload, filename: string): Promise<number | undefined> {
  const { docs } = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    depth: 0,
  })
  return docs[0] ? (docs[0].id as number) : undefined
}

/** id проекта по slug */
async function projectId(payload: Payload, slug: string): Promise<number | undefined> {
  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  return docs[0] ? (docs[0].id as number) : undefined
}

/** В узлах форматированного текста есть хоть одна буква */
function hasText(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false
  const n = node as { text?: unknown; children?: unknown[] }
  if (typeof n.text === 'string' && n.text.trim()) return true
  return (n.children ?? []).some(hasText)
}

/** Поле форматированного текста заполнено (пустые абзацы не в счёт) */
function richHasText(value: unknown): boolean {
  const root = (value as { root?: { children?: unknown[] } } | null | undefined)?.root
  return hasText({ children: root?.children })
}

const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0

async function main() {
  console.log('[seed-service-pages] старт')
  const payload = await getPayload({ config: payloadConfig })

  // draft: true — берём и черновик, если он новее публикации
  const { docs } = await payload.find({
    collection: 'services',
    limit: 100,
    depth: 0,
    draft: true,
  })

  for (const seed of SERVICES) {
    const doc = docs.find((d) => d.slug === seed.slug)
    if (!doc) {
      payload.logger.warn(`[seed-service-pages] услуга ${seed.slug} не найдена — пропущена`)
      continue
    }

    const patch: Record<string, unknown> = {}
    const done: string[] = []

    if (seed.sub && !filled(doc.heroSubheadline)) {
      patch.heroSubheadline = seed.sub
      done.push('подзаголовок')
    }
    if (seed.hero && !populatedId(doc.heroImage)) {
      const id = await mediaId(payload, seed.hero)
      if (id) {
        patch.heroImage = id
        done.push('фото в хиро')
      } else payload.logger.warn(`[seed-service-pages] фото не найдено: ${seed.hero}`)
    }
    // описание: заполняем только пустые блоки
    if (seed.story) {
      const existing = (doc.story ?? {}) as Record<string, unknown>
      const blocks: Record<string, unknown> = {}
      const names: string[] = []
      for (const key of Object.keys(BLOCK_NAMES) as StoryKey[]) {
        const nodes = seed.story[key]
        if (!nodes || richHasText(existing[key])) continue
        blocks[key] = rich(...nodes)
        names.push(BLOCK_NAMES[key])
      }
      if (Object.keys(blocks).length) {
        // группа уходит целиком — уже заполненные блоки передаём как есть
        patch.story = { ...existing, ...blocks }
        done.push(`описание (${names.join(', ')})`)
      }
    }
    if (seed.gallery && !doc.gallery?.length) {
      const items = []
      for (const g of seed.gallery) {
        const id = await mediaId(payload, g.photo)
        if (!id) {
          payload.logger.warn(`[seed-service-pages] фото не найдено: ${g.photo}`)
          continue
        }
        items.push({ image: id, caption: g.caption ?? null })
      }
      if (items.length) {
        patch.gallery = items
        done.push(`коллекция (${items.length})`)
      }
    }
    if (seed.projects && !doc.relatedProjects?.length) {
      const ids = []
      for (const slug of seed.projects) {
        const id = await projectId(payload, slug)
        if (!id) {
          payload.logger.warn(`[seed-service-pages] проект не найден: ${slug}`)
          continue
        }
        ids.push(id)
      }
      if (ids.length) {
        patch.relatedProjects = ids
        done.push(`проекты (${ids.length})`)
      }
    }

    if (!done.length) {
      payload.logger.info(`[seed-service-pages] ${seed.slug}: всё уже заполнено — не трогаем`)
      continue
    }

    await payload.update({
      collection: 'services',
      id: doc.id,
      data: patch,
      draft: doc._status === 'draft',
    })
    payload.logger.info(
      `[seed-service-pages] ${seed.slug}: ${done.join(', ')}${doc._status === 'draft' ? ' (в черновик — услуга не опубликована)' : ''}`,
    )
  }

  payload.logger.info('✅ Страницы услуг наполнены')
}

/** Связь приходит числом (depth 0) — заполнена, если это число */
function populatedId(rel: unknown): boolean {
  return rel !== null && rel !== undefined
}

await main().catch((err) => {
  console.error('Ошибка seed-service-pages:', err)
  process.exit(1)
})
