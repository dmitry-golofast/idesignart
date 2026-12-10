/**
 * Демо-наполнение посадочных страниц услуг (/services/[slug]) — под дизайн
 * страницы по референсу (primedecor.framer.website, страница проекта):
 * строка полей под фото в хиро, описание из шести блоков в две колонки,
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

/** Шесть блоков описания услуги — поля группы story */
type StoryKey = 'overview' | 'challenge' | 'solution' | 'features' | 'result' | 'feedback'

interface SeedService {
  slug: string
  /** Подзаголовок в хиро */
  sub?: string
  /** Фото в хиро (файл в библиотеке media) */
  hero?: string
  /** Строка полей под фото */
  facts?: Record<'client' | 'location' | 'projectType' | 'year' | 'budget', string>
  /** Описание услуги: текст блоков в узлах Lexical */
  story?: Partial<Record<StoryKey, Node[]>>
  /** Коллекция картинок с заголовком */
  gallery?: { photo: string; caption?: string }[]
  /** «Другие проекты» — slug проектов */
  projects?: string[]
}

/* ---------- Lexical (форматированный текст Payload) ---------- */
/* format: 1 — жирный, 2 — курсив */
const text = (t: string, format = 0): Node => ({ type: 'text', format, text: t })
const p = (t: string): Node => ({ type: 'paragraph', children: [text(t)] })
/** Отзыв набран курсивом — как цитата у референса */
const quote = (t: string): Node => ({ type: 'paragraph', children: [text(t, 2)] })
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
    facts: {
      client: 'Семья с детьми',
      location: 'Москва',
      projectType: 'Квартира 96 м²',
      year: '2025',
      budget: '2,4 млн ₽',
    },
    story: {
      overview: [
        p('Дизайн-проект — это не набор красивых картинок, а инструкция, по которой квартира получается именно такой, как вы задумали, — и в ту сумму, на которую рассчитывали.'),
      ],
      challenge: [
        p('Планировка не вмещает ваши сценарии: не хватает мест хранения, а комнаты «не того» размера. Страх, что ремонт выйдет за бюджет: цены растут, а смету строители пересчитывают по ходу дела. Картинки из Pinterest не складываются в целый интерьер: по отдельности красиво, вместе — пёстро.'),
      ],
      solution: [
        p('Сначала разбираемся, как вы живёте: кто, когда и что делает дома. Планировка всегда начинается с привычек, а не с мебели. Затем подбираем стиль и палитру, собираем визуализации и только после вашего согласия выпускаем чертежи.'),
      ],
      features: [
        ul([
          li('Планировочное решение', 'обмерный план, два-три варианта расстановки и итоговый план с привязкой сантехники и электрики.'),
          li('3D-визуализации', 'фотореалистичные ракурсы каждой комнаты: свет, материалы, мебель.'),
          li('Рабочая документация', 'альбом чертежей для строителей: перегородки, электрика, сантехника, отделка.'),
          li('Ведомость отделки и комплектации', 'смета с конкретными артикулами: плитка, краска, свет, мебель — с ценами и поставщиками.'),
        ]),
      ],
      result: [
        p('Квартира собирается как конструктор: бригада работает по чертежам, вы закупаете по списку, а каждая покупка уже «нарисована» в проекте — не нужно гадать, сочетается ли диван со шторами.'),
      ],
      feedback: [quote('Ремонт шёл по плану, ни одного «додумаем по ходу». Визуализации и результат совпали до деталей.')],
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
    facts: {
      client: 'Дизайн-студия',
      location: 'Москва',
      projectType: 'Дом 320 м²',
      year: '2025',
      budget: '180 000 ₽',
    },
    story: {
      overview: [
        p('Визуализация отвечает на вопрос «как это будет выглядеть на самом деле» — до того, как куплен первый материал.'),
      ],
      challenge: [
        p('Рендеры «как в игре»: пластиковые материалы, плоский свет и никакого воздуха. Студии ставят в очередь на месяц — а показать идею нужно на этой неделе. Эскиза от руки уже мало: заказчик хочет увидеть материал, свет и вид из окна.'),
      ],
      solution: [
        p('Работаем по чертежам, планам или эскизам: от вас нужны планировка, пара референсов и список материалов, если он уже есть. Если референсов нет — подберём палитру и фактуры сами и согласуем с вами до начала рендера. Моделирование занимает 3–5 дней, материалы и свет — ещё 2–3, рендер и постобработка — два дня.'),
      ],
      features: [
        ul([
          li('Моделирование', 'по чертежам, планам или эскизам: геометрия точно в размерах.'),
          li('Материалы и свет', 'текстуры из реальных каталогов, свет — по фактическим точкам.'),
          li('Рендеры до 4K', 'каждое помещение в нескольких ракурсах, кадры под презентацию и печать.'),
          li('Правки', 'две итерации включены — работаем до полного совпадения с идеей.'),
        ]),
      ],
      result: [
        p('Кадры, по которым принимают решения: инвестор видит объект, заказчик — свою будущую квартиру, а бригада — каким должен быть свет.'),
      ],
      feedback: [quote('Показали рендер заказчику вместо трёх часов объяснений — и получили согласие в тот же день.')],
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
    facts: {
      client: 'Хозяин квартиры',
      location: 'Москва',
      projectType: 'Квартира 120 м²',
      year: '2024',
      budget: '90 000 ₽',
    },
    story: {
      overview: [
        p('Планировочное решение — фундамент проекта. Ошибиться в цвете стен легко исправить, ошибиться в стенах — уже нет.'),
      ],
      challenge: [
        p('Комнаты «не того» размера: гостиная пустует, а кухня тесная. Некуда поставить шкафы — и вещи живут на стульях. Переезд стен уже на стройке оборачивается доплатами и срывом сроков.'),
      ],
      solution: [
        p('Начинаем с интервью: кто живёт в квартире, что любит, где работает и как отдыхает. Каждый вариант планировки собираем вокруг этих сценариев — и честно показываем плюсы и минусы всех трёх.'),
      ],
      features: [
        ul([
          li('Обмерный план', 'точные размеры квартиры после выравнивания стен.'),
          li('Два-три варианта планировки', 'с расстановкой мебели и привязкой сантехники.'),
          li('План демонтажа и монтажа', 'какие стены убираем и где строим новые — с учётом несущих.'),
          li('План электрики и света', 'розетки, выключатели и сценарии освещения по каждой зоне.'),
        ]),
      ],
      result: [
        p('Чертёж, по которому строители ничего не додумывают: где стоит перегородка, куда выходит дверь и почему диван именно здесь. Все решения приняты до того, как вы купите первый кирпич.'),
      ],
      feedback: [quote('Второй вариант оказался неожиданным — и оказался нашим. Прошло два года, и квартира всё ещё удобная.')],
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
    facts: {
      client: 'Заказчик',
      location: 'Подмосковье',
      projectType: 'Дом 350 м²',
      year: '2025',
      budget: '150 000 ₽',
    },
    story: {
      overview: [
        p('Надзор — это когда за соответствие проекту отвечает дизайнер, а не прораб «на глаз» и не вы в выходные.'),
      ],
      challenge: [
        p('Бригада «упростила» решение — и на объекте уже другой проект. Материалы привезли не те: цвет, фактура, размер — всё «примерно такое». Заказчик узнаёт о проблеме, когда переделка уже стоит денег.'),
      ],
      solution: [
        ul([
          li('Проверяем разметку до возведения перегородок'),
          li('Согласуем замены материалов до закупки'),
          li('Контролируем посадку света и мебели по чертежам'),
          li('Фиксируем отклонения и следим за исправлением'),
        ]),
      ],
      features: [
        ul([
          li('Выезды на объект', 'по этапам работ: разметка, черновая отделка, чистовая, свет.'),
          li('Ответы на вопросы бригады', 'дизайнер поясняет чертежи — в чате или на объекте.'),
          li('Проверка соответствия проекту', 'сверяем размеры, материалы и посадку мебели.'),
          li('Отчёты после каждого визита', 'фото, замечания и список правок — вам на почту.'),
        ]),
      ],
      result: [
        p('Объект сдан в срок и в смету. Всё, что на визуализациях, стоит на своих местах, а спорные моменты решены до того, как стали переделкой.'),
      ],
      feedback: [quote('Ни одного «так тоже можно». Всё как в проекте, и смета не выросла ни на рубль.')],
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
    facts: {
      client: 'IT-компания',
      location: 'Москва',
      projectType: 'Офис 450 м²',
      year: '2026',
      budget: '1,2 млн ₽',
    },
    story: {
      overview: [
        p('Проект офиса начинается не с мебели, а с того, как устроена ваша компания: кто с кем общается, где проходят встречи и что нужно для концентрации.'),
      ],
      challenge: [
        p('Открытое пространство шумит, кабинеты съедают метры, а переговорных всё равно не хватает. Рабочие места покупают «на глаз» — и потом половина стоит пустой.'),
      ],
      solution: [
        p('Сначала разбираем структуру команды: отделы, встречи, режим работы. Затем раскладываем зоны — открытые места, тихие комнаты, переговорные и кухню — и проверяем сценарии на плане, прежде чем что-либо покупать.'),
      ],
      features: [
        ul([
          li('Планировка зон', 'открытые места, тихие комнаты и переговорные под задачи команды.'),
          li('Визуализации', 'ракурсы ключевых зон до закупки мебели.'),
          li('Рабочая документация', 'чертежи для строителей и монтажников.'),
          li('Ведомость комплектации', 'мебель, свет и отделка с артикулами.'),
        ]),
      ],
      result: [
        p('Сотрудники получают места под свои задачи: звонки проходят в переговорных, а не в открытом пространстве, и каждая зона занята каждый день.'),
      ],
      feedback: [quote('В офис впервые не пришлось никого пересаживать: все сели по плану и остались довольны.')],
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
  challenge: 'задача',
  solution: 'решение',
  features: 'особенности',
  result: 'результат',
  feedback: 'отзыв',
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
    // строка полей: заполняем, только если все шесть пустые
    const facts = doc.heroFacts ?? {}
    if (seed.facts && !Object.values(facts).some(filled)) {
      patch.heroFacts = seed.facts
      done.push('поля под фото')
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
