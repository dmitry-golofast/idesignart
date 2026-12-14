import { CollectionConfig } from 'payload'

export const Services: CollectionConfig = {
  slug: 'services',
  admin: {
    group: 'Услуги',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'cardImage', 'featured', 'order', '_status'],
    description:
      'Каждая услуга = отдельная посадочная страница под SEO/рекламу.',
  },
  versions: { drafts: true },
  defaultSort: 'order',
  access: {
    read: ({ req: { user } }) =>
      user ? true : { _status: { equals: 'published' } },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: { position: 'sidebar', description: 'URL: /services/{slug}' },
    },
    {
      name: 'cardImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Фото карточки',
      admin: {
        description:
          'Фото для карточки в блоке «Чем мы можем помочь» (сетка на главной и /services).',
      },
    },
    {
      name: 'tagline',
      type: 'text',
      label: 'Подзаголовок карточки',
      admin: {
        description: 'Короткий caps-подзаголовок под названием услуги (2–4 слова).',
      },
    },
    {
      name: 'shortDescription',
      type: 'textarea',
      required: true,
      admin: { description: '1 предложение для карточки в сетке услуг.' },
    },
    {
      name: 'heroHeadline',
      type: 'text',
      required: true,
      admin: { description: 'H1 посадочной страницы услуги.' },
    },
    {
      name: 'heroSubheadline',
      type: 'textarea',
    },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
    },
    // ===== Коллекция картинок =====
    // Сетка фотографий и визуализаций с общим заголовком — на месте
    // Before / After у референса
    {
      name: 'galleryTitle',
      type: 'text',
      label: 'Заголовок коллекции картинок',
      defaultValue: 'Примеры работ',
    },
    {
      name: 'gallery',
      type: 'array',
      label: 'Коллекция картинок',
      admin: { description: 'Фотографии и визуализации по услуге — сеткой под описанием.' },
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          required: true,
        },
        {
          name: 'caption',
          type: 'text',
          label: 'Подпись',
        },
      ],
    },
    // ===== Описание услуги =====
    // Два необязательных блока — «Обзор» и «Наше решение» (как Overview / Our
    // Solution в описании проекта у референса — primedecor). На странице идут
    // в две колонки; пустые не показываются
    {
      name: 'story',
      type: 'group',
      label: 'Описание услуги',
      admin: {
        description:
          'Два блока описания — «Обзор» и «Наше решение». Пустые на странице не показываются.',
      },
      fields: [
        { name: 'overview', type: 'richText', label: 'Обзор' },
        { name: 'solution', type: 'richText', label: 'Наше решение' },
      ],
    },
    {
      name: 'pricing',
      type: 'group',
      label: 'Стоимость',
      fields: [
        {
          name: 'priceFrom',
          type: 'number',
          label: 'Цена от, ₽',
        },
        {
          name: 'unit',
          type: 'select',
          defaultValue: 'project',
          options: [
            { label: 'за м²', value: 'sqm' },
            { label: 'за проект', value: 'project' },
            { label: 'за час', value: 'hour' },
            { label: 'за рендер', value: 'render' },
          ],
        },
        {
          name: 'note',
          type: 'text',
          label: 'Примечание',
        },
      ],
    },
    {
      name: 'relatedProjects',
      type: 'relationship',
      relationTo: 'projects',
      hasMany: true,
      admin: { description: 'Кейсы по этой услуге.' },
    },
    // SEO-поля (meta.title/description/image/noindex) добавляет плагин
    // @payloadcms/plugin-seo — см. payload.config.ts
    {
      name: 'order',
      type: 'number',
      label: 'Порядок сортировки',
      defaultValue: 0,
      admin: { position: 'sidebar', description: 'Меньше число — выше в сетке услуг на главной.' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
  ],
  timestamps: true,
}
