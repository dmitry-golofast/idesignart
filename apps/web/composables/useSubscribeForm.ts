import { ref } from 'vue'
import { z } from 'zod'

/**
 * useSubscribeForm — подписка на рассылку (коллекция `subscriptions`).
 *
 * Одно поле email. Согласие на обработку данных посетитель даёт самой
 * отправкой: под полем стоит примечание со ссылкой на политику, поэтому
 * в CMS уходит consent: true. Откуда пришёл адрес (source в CMS: footer,
 * blog, …) передаётся параметром.
 *
 * Валидация через zod, состояние pending/success/error — как в useLeadForm.
 */

const subscribeSchema = z.object({
  email: z.string().trim().email('Введите корректный email'),
})

/** Ответ Payload, когда адрес уже есть в базе: поле email — unique */
function isDuplicate(e: unknown): boolean {
  const errors = (e as { data?: { errors?: Array<{ name?: string, data?: { errors?: Array<{ path?: string, message?: string }> } }> } })?.data?.errors
  return Boolean(
    errors?.some(err =>
      err.name === 'ValidationError'
      && err.data?.errors?.some(field => field.path === 'email' && /unique/i.test(field.message ?? '')),
    ),
  )
}

export function useSubscribeForm(source: string) {
  const config = useRuntimeConfig()
  const base = config.public.payloadApiUrl as string

  const email = ref('')
  const pending = ref(false)
  const success = ref(false)
  /** Текст состояния успеха: новая подписка или «уже подписаны» */
  const message = ref('')
  const error = ref<string | null>(null)

  async function submit() {
    pending.value = true
    error.value = null

    const parsed = subscribeSchema.safeParse({ email: email.value })
    if (!parsed.success) {
      error.value = parsed.error.issues[0]?.message ?? 'Введите корректный email'
      pending.value = false
      return false
    }

    try {
      await $fetch(`${base}/api/subscriptions`, {
        method: 'POST',
        body: { email: parsed.data.email, source, consent: true },
      })
      message.value = 'Вы подписаны. Спасибо!'
      success.value = true
      return true
    } catch (e: unknown) {
      // Адрес уже в базе — для посетителя это та же новость, что и подписка
      if (isDuplicate(e)) {
        message.value = 'Этот email уже подписан.'
        success.value = true
        return true
      }
      error.value = 'Не удалось подписаться. Попробуйте позже.'
      return false
    } finally {
      pending.value = false
    }
  }

  return { email, pending, success, message, error, submit }
}
