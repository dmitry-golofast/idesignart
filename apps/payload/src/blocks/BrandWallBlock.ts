import type { Block } from 'payload'

/**
 * BrandWall — «Бренды»: бегущая стена логотипов. Социальное доказательство —
 * ставится сразу за первым экраном (§3.2 REFERENCES_AND_STRATEGY).
 *
 * Несколько строк логотипов, каждая уходит за оба края экрана; соседние
 * строки едут в противоположные стороны, у краёв логотипы растворяются.
 * Оформление и движение — в компоненте BrandWall.vue, здесь только контент.
 *
 * Без ручного выбора (items) показывается базовый набор — популярные в России
 * бренды мебели. Их файлы лежат в сайте (apps/web/public/images/brands),
 * список — в BrandWall.vue.
 */

export const BrandWallBlock: Block = {
  slug: 'brand-wall',
  labels: { singular: 'Бренды — бегущая стена', plural: 'Бренды — бегущая стена' },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Заголовок',
      required: true,
      maxLength: 60,
      defaultValue: 'Бренды, с которыми мы работаем',
    },
    {
      name: 'rows',
      type: 'number',
      label: 'Строк логотипов',
      min: 2,
      max: 5,
      defaultValue: 3,
      admin: {
        description:
          'Соседние строки едут в противоположные стороны. Логотипы раскладываются по строкам по порядку, слева направо.',
      },
    },
    {
      name: 'items',
      type: 'array',
      label: 'Логотипы (ручной выбор)',
      labels: { singular: 'Логотип', plural: 'Логотипы' },
      admin: {
        description:
          'Пусто — базовый набор популярных брендов. Свои логотипы показываются в один цвет: нужен PNG или WebP с прозрачным фоном, без полей.',
      },
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          label: 'Логотип',
          required: true,
          admin: { description: 'Горизонтальный логотип с прозрачным фоном, от 400 px по ширине' },
        },
        {
          name: 'name',
          type: 'text',
          label: 'Название бренда',
          required: true,
          maxLength: 40,
          admin: { description: 'Для скринридеров и поиска по картинкам' },
        },
      ],
    },
  ],
}
