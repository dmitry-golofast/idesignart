import { Block } from 'payload'

/**
 * Testimonials — «Отзывы»: один крупный слайд с цитатой клиента (редизайн
 * по мотивам блока «What our client saying» на primedecor.framer.website).
 * Оформление и автопрокрутка — в компоненте TestimonialsSection.vue.
 *
 * Слайд листается сам каждые 6 секунд и стрелками. На десктопе справа от
 * цитаты стоит фото, на телефоне оно становится миниатюрой у имени.
 */
export const TestimonialsBlock: Block = {
  slug: 'testimonials',
  labels: { singular: 'Отзывы', plural: 'Отзывы' },
  fields: [
    {
      name: 'eyebrow',
      type: 'text',
      label: 'Надзаголовок',
      defaultValue: 'Отзывы клиентов',
      admin: { description: 'Мелкая строка в скобках над заголовком' },
    },
    { name: 'title', type: 'text', label: 'Заголовок', required: true },
    {
      name: 'items',
      type: 'array',
      label: 'Отзывы',
      minRows: 1,
      admin: { description: 'Каждый отзыв — один слайд. Слайды идут по порядку.' },
      fields: [
        { name: 'quote', type: 'textarea', label: 'Текст отзыва', required: true },
        { name: 'author', type: 'text', label: 'Автор', required: true },
        { name: 'role', type: 'text', label: 'Контекст (напр. «Квартира 84 м²»)' },
        {
          name: 'photo',
          type: 'upload',
          relationTo: 'media',
          label: 'Фото',
          admin: {
            description:
              'Портрет клиента или фото проекта. На десктопе стоит справа от цитаты, на телефоне — миниатюра у имени. Лучше вертикальный кадр 3:4 без полей.',
          },
        },
        {
          name: 'rating',
          type: 'number',
          label: 'Оценка, звёзд',
          min: 0,
          max: 5,
          defaultValue: 5,
          admin: { description: 'От 1 до 5 звёзд под цитатой. 0 — звёзд не показывать.' },
        },
      ],
    },
  ],
}
