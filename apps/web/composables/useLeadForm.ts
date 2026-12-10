import { reactive, ref } from 'vue'
import { z } from 'zod'

/**
 * useLeadForm — отправка заявки в Payload (коллекция `leads`).
 *
 * Валидация через zod, состояние pending/success/error.
 * validate — та же проверка без отправки: нужна форме, у которой есть
 * собственные условия (обязательный телефон), чтобы показать все ошибки
 * за один раз, а не после того, как выполнены её собственные.
 * Используется в ContactForm (блок заявки) и ContactsForm (страница /contacts).
 */

const leadSchema = z.object({
  name: z.string().min(2, 'Имя должно быть не короче 2 символов'),
  email: z.string().email('Некорректный email').optional().or(z.literal('')),
  phone: z.string().min(6, 'Некорректный телефон').optional().or(z.literal('')),
  // number: ID услуги приходит из Payload (postgres serial), v-model USelect кладёт его как есть
  service: z.union([z.string(), z.number()]).optional(),
  message: z.string().min(10, 'Расскажите подробнее (минимум 10 символов)'),
  propertyType: z.string().optional(),
  area: z.number().optional(),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  source: z.string().default('website'),
  consent: z.literal(true, { errorMap: () => ({ message: 'Требуется согласие на обработку данных' }) }),
}).refine(
  data => data.email || data.phone,
  { message: 'Укажите email или телефон для связи', path: ['contact'] },
)

export type LeadFormData = z.input<typeof leadSchema>

export function useLeadForm() {
  const config = useRuntimeConfig()
  const base = config.public.payloadApiUrl as string

  const pending = ref(false)
  const success = ref(false)
  const error = ref<string | null>(null)
  const errors = ref<Record<string, string>>({})

  const form = reactive<LeadFormData>({
    name: '',
    email: '',
    phone: '',
    service: '',
    message: '',
    propertyType: '',
    area: undefined,
    budget: '',
    timeline: '',
    source: 'website',
    consent: false as unknown as true,
  })

  function reset() {
    Object.assign(form, {
      name: '', email: '', phone: '', service: '', message: '',
      propertyType: '', area: undefined, budget: '', timeline: '',
      source: 'website', consent: false,
    })
    success.value = false
    error.value = null
    errors.value = {}
  }

  /** Проверить форму по схеме, заполнить errors и вернуть проверенные
   *  данные. null — есть ошибки. Отправка уходит с теми же данными */
  function validate() {
    errors.value = {}

    const parsed = leadSchema.safeParse(form)
    if (parsed.success) return parsed.data
    parsed.error.issues.forEach((issue) => {
      const key = issue.path[0]?.toString() ?? '_'
      errors.value[key] = issue.message
    })
    return null
  }

  async function submit() {
    pending.value = true
    error.value = null

    const data = validate()
    if (!data) {
      pending.value = false
      return false
    }

    try {
      await $fetch(`${base}/api/leads`, {
        method: 'POST',
        body: {
          name: data.name,
          contact: {
            email: data.email || undefined,
            phone: data.phone || undefined,
          },
          service: data.service || undefined,
          projectDetails: {
            propertyType: data.propertyType || undefined,
            area: data.area || undefined,
            budget: data.budget || undefined,
            timeline: data.timeline || undefined,
          },
          message: data.message,
          source: data.source,
          consent: data.consent,
        },
      })
      success.value = true
      return true
    } catch (e: any) {
      error.value = e?.data?.message || 'Не удалось отправить заявку. Попробуйте позже.'
      return false
    } finally {
      pending.value = false
    }
  }

  return { form, pending, success, error, errors, submit, reset, validate }
}
