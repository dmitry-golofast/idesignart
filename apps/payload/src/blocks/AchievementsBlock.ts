import type { Block } from 'payload'

/**
 * Achievements — «Достижения»: ряд карточек с крупными числами. Ставится
 * следом за блоком about-ribbon (референс — карточки под лентой в разделе
 * About на primedecor.framer.website); числа «накручиваются», когда
 * карточка входит в экран. Оформление — в компоненте Achievements.vue,
 * здесь только показатели.
 */

export const AchievementsBlock: Block = {
  slug: 'achievements',
  labels: { singular: 'Достижения (цифры)', plural: 'Достижения (цифры)' },
  fields: [
    {
      name: 'items',
      type: 'array',
      label: 'Показатели',
      minRows: 1,
      maxRows: 8,
      labels: { singular: 'Показатель', plural: 'Показатели' },
      admin: {
        description: 'На широком экране — четыре карточки в ряд, остальные переносятся.',
      },
      defaultValue: [
        { value: 10, unit: 'лет', label: 'практики в дизайне интерьеров' },
        { value: 120, suffix: '+', unit: 'проектов', label: 'от концепции до реализации' },
        { value: 98, suffix: '%', unit: 'клиентов', label: 'рекомендуют нас близким' },
        { value: 23, unit: 'наград', label: 'публикации и премии в дизайне' },
      ],
      fields: [
        { name: 'value', type: 'number', label: 'Число', required: true, min: 0 },
        {
          name: 'prefix',
          type: 'text',
          label: 'Перед числом',
          maxLength: 3,
          admin: { description: 'Напр. «>», «~». На сайте — тем же кеглем, что и число' },
        },
        {
          name: 'suffix',
          type: 'text',
          label: 'После числа',
          maxLength: 6,
          admin: { description: 'Напр. «+», «%». На сайте — тем же кеглем, что и число' },
        },
        {
          name: 'unit',
          type: 'text',
          label: 'Подпись в скобках у числа',
          maxLength: 24,
          admin: { description: 'Напр. «лет», «проектов» — мелким шрифтом справа сверху от числа' },
        },
        { name: 'label', type: 'text', label: 'Подпись', required: true, maxLength: 60 },
      ],
    },
  ],
}
