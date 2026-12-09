import type { Block } from 'payload'
import { buildCtaGroup } from '../fields/appearance'

/**
 * AboutRibbon — «О нас»: заголовок главы, текст над лентой и уходящая за края
 * экрана анимированная лента фотографий (референс — раздел About на
 * primedecor.framer.website). Достижения — отдельный блок achievements,
 * ставится следом за этим.
 * Оформление и движение ленты — в компоненте AboutRibbon.vue, здесь только контент.
 */

export const AboutRibbonBlock: Block = {
  slug: 'about-ribbon',
  labels: { singular: 'О нас — лента', plural: 'О нас — ленты' },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Заголовок',
      required: true,
      maxLength: 60,
      defaultValue: 'О нас',
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'Текст над лентой',
      maxLength: 320,
      defaultValue:
        'Сначала слушаем — потом рисуем. Изучаем сценарии дня, соединяем эстетику с функциональностью и доводим каждый интерьер до последнего выключателя.',
    },
    buildCtaGroup('Кнопка', { label: 'Больше о студии', href: '/about' }),
    {
      name: 'items',
      type: 'array',
      label: 'Кадры ленты (ручной выбор)',
      maxRows: 12,
      labels: { singular: 'Кадр', plural: 'Кадры' },
      admin: {
        description:
          'Выбранные кадры идут в ленте в этом порядке. Если пусто — лента собирается из обложек избранных проектов (галочка featured у проекта).',
      },
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          label: 'Фото',
          required: true,
          admin: { description: 'Вертикальный кадр от 800 px по высоте; на сайте показывается в пропорции 4:5' },
        },
        {
          name: 'alt',
          type: 'text',
          label: 'Alt фото',
          maxLength: 120,
          admin: { description: 'Описание для скринридеров и поиска по картинкам' },
        },
      ],
    },
    {
      name: 'limit',
      type: 'number',
      label: 'Кол-во кадров',
      defaultValue: 8,
      admin: {
        description: 'Работает только в авто-режиме: сколько обложек избранных проектов взять в ленту',
      },
    },
  ],
}
