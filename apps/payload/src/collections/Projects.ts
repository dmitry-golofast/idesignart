import { CollectionConfig } from 'payload'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    group: 'Портфолио',
    useAsTitle: 'title',
    defaultColumns: [
      'title',
      'categories',
      'area',
      'status',
      'featured',
      '_status',
      'updatedAt',
    ],
    description:
      'Кейсы портфолио. Каждая страница кейса — посадочная для SEO long-tail трафика.',
  },
  versions: { drafts: true },
  access: {
    read: ({ req: { user } }) =>
      user ? true : { _status: { equals: 'published' } },
  },
  // Порядок полей — как на странице кейса: хиро с полями под фото →
  // описание → галерея. Параметры проекта — справочные данные для карточек
  // и фильтров, поэтому идут после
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
      admin: { position: 'sidebar', description: 'URL: /portfolio/{slug}' },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      admin: {
        description:
          'Краткое описание для карточек и мета-тегов. На странице кейса — подзаголовок в хиро.',
      },
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: { description: 'Обложка кейса: фото в хиро страницы и в карточках.' },
    },
    // ===== Строка полей под фото в хиро =====
    // Как строка Client / Location / Service / … на референсе (primedecor).
    // Значение, заполненное здесь, главнее; пустое поле берётся из
    // «Параметров проекта» (тип и площадь, локация, год, бюджет, а свободные
    // места в строке занимают стиль и срок)
    {
      name: 'heroFacts',
      type: 'group',
      label: 'Поля под фото',
      admin: {
        description:
          'Строка полей под фото в хиро страницы. Показываются только заполненные — всего не больше шести. Пустое поле берётся из «Параметров проекта».',
      },
      fields: [
        { name: 'client', type: 'text', label: 'Клиент' },
        { name: 'location', type: 'text', label: 'Локация' },
        { name: 'service', type: 'text', label: 'Услуга' },
        { name: 'projectType', type: 'text', label: 'Тип проекта' },
        { name: 'year', type: 'text', label: 'Год реализации' },
        { name: 'budget', type: 'text', label: 'Бюджет' },
      ],
    },
    // ===== Описание проекта =====
    // Шесть необязательных блоков — как описание проекта у референса
    // (primedecor): Overview / The Challenge / Our Solution / Key Features /
    // The Result / Client Feedback. На странице идут в две колонки; пустые
    // не показываются
    {
      name: 'story',
      type: 'group',
      label: 'Описание проекта',
      admin: {
        description:
          'Шесть блоков описания. Это SEO-контент — пишите подробно. Заполняйте нужные — пустые на странице не показываются.',
      },
      fields: [
        { name: 'overview', type: 'richText', label: 'Обзор' },
        { name: 'challenge', type: 'richText', label: 'Задача' },
        { name: 'solution', type: 'richText', label: 'Наше решение' },
        { name: 'features', type: 'richText', label: 'Ключевые особенности' },
        { name: 'result', type: 'richText', label: 'Результат' },
        {
          name: 'feedback',
          type: 'richText',
          label: 'Отзыв клиента',
          admin: { description: 'Показывается курсивом, как цитата.' },
        },
      ],
    },
    // ===== Галерея =====
    {
      name: 'galleryTitle',
      type: 'text',
      label: 'Заголовок галереи',
      defaultValue: 'Галерея проекта',
    },
    {
      name: 'gallery',
      type: 'array',
      label: 'Галерея',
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
        },
        {
          name: 'type',
          type: 'select',
          label: 'Тип картинки',
          defaultValue: 'after',
          admin: { description: 'Плашка в углу картинки («До», «План» и т. п.).' },
          options: [
            { label: 'До', value: 'before' },
            { label: 'После', value: 'after' },
            { label: '3D-визуализация', value: 'render' },
            { label: 'План', value: 'plan' },
          ],
        },
      ],
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: {
        position: 'sidebar',
        description: 'Тип проекта, стиль — формирует кластеры и фильтры.',
      },
    },
    // ===== Параметры проекта =====
    // Структурированные данные для карточек, фильтров и строки полей под фото
    {
      name: 'details',
      type: 'group',
      label: 'Параметры проекта',
      admin: {
        description:
          'Эти данные → карточки, структурированный сниппет в выдаче и фильтры на сайте, а также — с запасом — строка полей под фото.',
      },
      fields: [
        { name: 'area', type: 'number', label: 'Площадь, м²' },
        {
          name: 'propertyType',
          type: 'select',
          label: 'Тип объекта',
          options: [
            { label: 'Квартира', value: 'apartment' },
            { label: 'Дом', value: 'house' },
            { label: 'Офис', value: 'office' },
            { label: 'Ресторан / HoReCa', value: 'hospitality' },
            { label: 'Retail', value: 'retail' },
            { label: 'Другое', value: 'other' },
          ],
        },
        {
          name: 'style',
          type: 'select',
          label: 'Стиль',
          options: [
            { label: 'Современный', value: 'modern' },
            { label: 'Минимализм', value: 'minimal' },
            { label: 'Скандинавский', value: 'scandi' },
            { label: 'Лофт', value: 'loft' },
            { label: 'Классика', value: 'classic' },
            { label: 'Неоклассика', value: 'neoclassic' },
            { label: 'Джапанди', value: 'japandi' },
            { label: 'Другое', value: 'other' },
          ],
        },
        { name: 'location', type: 'text', label: 'Локация / город' },
        { name: 'year', type: 'number', label: 'Год реализации' },
        { name: 'duration', type: 'text', label: 'Срок (напр. «3 месяца»)' },
        {
          name: 'budgetRange',
          type: 'select',
          label: 'Диапазон бюджета',
          options: [
            { label: 'до 500 тыс ₽', value: 'under-500k' },
            { label: '500 тыс – 1 млн ₽', value: '500k-1m' },
            { label: '1–3 млн ₽', value: '1m-3m' },
            { label: '3+ млн ₽', value: 'over-3m' },
            { label: 'Не указан', value: 'private' },
          ],
        },
      ],
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Показывать на главной в «Избранных проектах».',
      },
    },
  ],
  timestamps: true,
}
