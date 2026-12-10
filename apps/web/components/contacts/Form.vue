<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { Setting } from '#shared/types/payload'

/**
 * ContactsForm — контакты студии и форма заявки на странице /contacts.
 *
 * Раскладка — как у формы на референсе (primedecor.framer.website, /contact):
 * слева контакты — подпись в скобках и крупное значение, справа — форма
 * под двумя вкладками. Поля — на линии: без рамок и фона, подпись над полем,
 * снизу тонкая линия.
 *
 * Вкладки делят заявку по намерению — как «say hello» / «get a quote»:
 * — «Написать нам»: имя, телефон, email и сообщение;
 * — «Рассчитать стоимость»: те же контакты и уточнения — услуга, тип
 *   объекта, площадь, бюджет, сроки. Уточнения ложатся в projectDetails лида,
 *   заявка уходит с источником «Калькулятор».
 *
 * Значения полей общие: переключение вкладок их не стирает. Источник лида
 * берётся только из вариантов поля source у коллекции leads — прочие значения
 * Payload отклоняет (validation:invalidSelection), и заявка не доходила бы.
 *
 * Контакты — из «Настроек»; фолбэк — public-конфиг (env), как в шапке и
 * подвале. Незаполненные не показываются. Отправка — useLeadForm (zod,
 * коллекция leads): при ошибке валидации фокус уходит на первое невалидное
 * поле, после отправки — на строку успеха.
 */

interface ContactLink {
  label: string
  href: string
  /** Открывать в новой вкладке — мессенджеры */
  external?: boolean
}
interface ContactItem {
  label: string
  links?: ContactLink[]
  /** Значение без ссылки — адрес */
  text?: string
}

const props = defineProps<{
  contacts?: Setting['contacts']
}>()

const config = useRuntimeConfig()

/* ---------- контакты ---------- */
const phone = computed(() => props.contacts?.phone || (config.public.phone as string) || '')
const email = computed(() => props.contacts?.email || (config.public.email as string) || '')
const whatsapp = computed(() => props.contacts?.whatsapp || (config.public.whatsapp as string) || '')
const telegram = computed(() => props.contacts?.telegram || (config.public.telegram as string) || '')

const contactItems = computed<ContactItem[]>(() => {
  const items: ContactItem[] = []
  if (phone.value) {
    items.push({
      label: '(Позвоните)',
      links: [{ label: phone.value, href: `tel:${phone.value.replace(/[^\d+]/g, '')}` }],
    })
  }
  if (email.value) {
    items.push({
      label: '(Напишите)',
      links: [{ label: email.value, href: `mailto:${email.value}` }],
    })
  }
  // «логин && ссылка» даёт пустую строку, когда логина нет, — такие
  // отсеиваются до фильтра по типу
  const messengerLinks: (ContactLink | '')[] = [
    whatsapp.value && { label: 'WhatsApp', href: `https://wa.me/${whatsapp.value}`, external: true },
    telegram.value && { label: 'Telegram', href: `https://t.me/${telegram.value}`, external: true },
  ]
  const messengers = messengerLinks.filter((link): link is ContactLink => Boolean(link))
  if (messengers.length) items.push({ label: '(Мессенджеры)', links: messengers })
  const address = props.contacts?.address?.trim()
  if (address) items.push({ label: '(Адрес)', text: address })
  return items
})

/* ---------- вкладки ---------- */
type TabKey = 'hello' | 'quote'
const TABS: {
  key: TabKey
  label: string
  submit: string
  source: 'website' | 'calculator'
  sentTitle: string
  sentText: string
}[] = [
  {
    key: 'hello',
    label: 'Написать нам',
    submit: 'Отправить сообщение',
    source: 'website',
    sentTitle: 'Заявка отправлена!',
    sentText: 'Спасибо! Свяжемся с вами в течение рабочего дня.',
  },
  {
    key: 'quote',
    label: 'Рассчитать стоимость',
    submit: 'Запросить расчёт',
    source: 'calculator',
    sentTitle: 'Запрос отправлен!',
    sentText: 'Спасибо! Рассчитаем стоимость и свяжемся с вами в течение рабочего дня.',
  },
]
const tab = ref<TabKey>('hello')
const active = computed(() => TABS.find(t => t.key === tab.value) ?? TABS[0]!)
const isQuote = computed(() => tab.value === 'quote')

const uid = useId()
const tablistEl = ref<HTMLElement | null>(null)

/** Клавиатура в списке вкладок: стрелки и Home/End выбирают вкладку и
 *  переносят на неё фокус (автовыбор — как в руководстве по ARIA-вкладкам) */
function onTabKey(event: KeyboardEvent, index: number) {
  const last = TABS.length - 1
  let next = -1
  if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1
  else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  if (next < 0) return
  // Стрелки не прокручивают страницу, Home/End не прыгают по документу
  event.preventDefault()
  tab.value = TABS[next]!.key
  tablistEl.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
}

/* ---------- форма ---------- */
const { form, submit, validate, pending, success, error, errors, reset } = useLeadForm()

watch(tab, () => {
  // Ошибки относятся к полям, которых на другой вкладке может не быть
  errors.value = {}
  error.value = null
  // После отправки другая вкладка открывается чистой — можно оставить
  // ещё одну заявку
  if (success.value) reset()
})

// Услуги — тот же запрос, что в блоке «Чем мы можем помочь» (useFetch
// дедуплицируется по ключу)
const { data: servicesData } = useServices()
const serviceOptions = computed(() =>
  (servicesData.value?.docs ?? []).map(s => ({ label: s.title, value: s.id })),
)

// Уточнения для расчёта. Варианты — простой текст: коллекция leads хранит
// их в текстовых полях projectDetails, без справочников
const PROPERTY_TYPES = ['Квартира', 'Дом или коттедж', 'Офис', 'Общественное пространство']
const BUDGETS = ['До 500 тыс. ₽', '500 тыс. – 1 млн ₽', '1–3 млн ₽', 'Свыше 3 млн ₽', 'Пока сложно оценить']
const TIMELINES = [
  'Как можно скорее',
  'В течение 1–3 месяцев',
  'В течение 3–6 месяцев',
  'Более 6 месяцев',
  'Пока присматриваюсь',
]

// Площадь держим строкой: v-model на type="number" отдаёт пустую строку, а
// схема ждёт число или пустое поле. Число уходит в форму при отправке
const areaInput = ref('')

/* ---------- валидация: фокус на первое невалидное поле ---------- */
const FIELD_IDS: Record<string, string> = {
  name: 'lead-name',
  phone: 'lead-phone',
  contact: 'lead-phone',
  email: 'lead-email',
  message: 'lead-message',
  service: 'lead-service',
  propertyType: 'lead-property',
  area: 'lead-area',
  budget: 'lead-budget',
  timeline: 'lead-timeline',
  consent: 'lead-consent',
}
// Поля в порядке следования на странице: фокус уходит на ближайшее
const FIELD_ORDER = [
  'lead-name',
  'lead-phone',
  'lead-email',
  'lead-service',
  'lead-property',
  'lead-area',
  'lead-budget',
  'lead-timeline',
  'lead-message',
  'lead-consent',
]
const invalid = (key: string) => Boolean(errors.value[key])
const describedBy = (id: string, ...keys: string[]) =>
  keys.some(invalid) ? `${id}-error` : undefined

// Полей другой вкладки нет в DOM — фокус идёт по видимым
function focusFirstInvalid() {
  const id = FIELD_ORDER.find(el => document.getElementById(el)?.getAttribute('aria-invalid') === 'true')
  if (id) document.getElementById(id)?.focus()
}

// Строка успеха. После отправки фокус переносится на неё: клавиатурный
// фокус не остаётся на кнопке, которой больше нет
const sentTitle = ref('')
const sentText = ref('')
const doneEl = ref<HTMLElement | null>(null)

async function onSubmit() {
  const current = active.value
  error.value = null

  // Сначала — общая проверка формы: пользователь видит все ошибки сразу,
  // а не по одной за попытку
  const valid = Boolean(validate())

  // Телефон обязателен в обеих вкладках: по нему связываются с клиентом.
  // Общая проверка требует «email или телефон» — на вкладке расчёта поля
  // email нет, поэтому её сообщение заменяем на своё
  const phoneMissing = !form.phone?.trim()
  if (phoneMissing) {
    delete errors.value.contact
    errors.value.phone = 'Укажите телефон для связи'
  }

  let areaInvalid = false
  if (isQuote.value) {
    const raw = areaInput.value.trim()
    areaInvalid = Boolean(raw) && !/^\d+([.,]\d+)?$/.test(raw)
    if (areaInvalid) errors.value.area = 'Укажите площадь числом'
    form.area = raw && !areaInvalid ? Number(raw.replace(',', '.')) : undefined
  } else {
    // Площадь вводится только для расчёта — в короткой заявке её нет
    form.area = undefined
  }

  if (!valid || phoneMissing || areaInvalid) {
    // Ошибки только что поставлены: ждём, пока они лягут в разметку —
    // фокус ищет поле по aria-invalid
    await nextTick()
    focusFirstInvalid()
    return
  }

  // Источник — только из вариантов поля source у лида (см. шапку файла)
  form.source = current.source
  const ok = await submit()
  if (ok) {
    sentTitle.value = current.sentTitle
    sentText.value = current.sentText
    await nextTick()
    doneEl.value?.focus({ preventScroll: true })
    return
  }
  // Ошибка вне видимых полей — общая строка над кнопкой. Сообщение сервера
  // (useLeadForm) остаётся как есть
  if (!error.value && !Object.keys(errors.value).some(k => k in FIELD_IDS)) {
    error.value = 'Не удалось отправить заявку. Попробуйте позже.'
  }
  await nextTick()
  focusFirstInvalid()
}
</script>

<template>
  <section class="lead container-article" :aria-labelledby="`${uid}-heading`">
    <div class="lead-grid" data-reveal="fade">
      <!-- Контакты студии: только заполненные -->
      <ul
        v-if="contactItems.length"
        class="lead-info"
        aria-label="Контакты студии"
      >
        <li
          v-for="item in contactItems"
          :key="item.label"
          class="lead-info-item"
        >
          <p class="lead-info-label">{{ item.label }}</p>
          <p class="lead-info-value">
            <template v-if="item.links?.length">
              <a
                v-for="link in item.links"
                :key="link.href"
                :href="link.href"
                class="lead-info-link"
                :target="link.external ? '_blank' : undefined"
                :rel="link.external ? 'noopener noreferrer' : undefined"
              >{{ link.label }}</a>
            </template>
            <template v-else>{{ item.text }}</template>
          </p>
        </li>
      </ul>

      <div class="lead-body">
        <h2 :id="`${uid}-heading`" class="sr-only">Как с нами связаться</h2>

        <!-- Вкладки: активная — с жирной линией снизу -->
        <div
          ref="tablistEl"
          class="lead-tabs"
          role="tablist"
          aria-label="Назначение заявки"
        >
          <button
            v-for="(t, i) in TABS"
            :id="`${uid}-${t.key}-tab`"
            :key="t.key"
            type="button"
            role="tab"
            class="lead-tab"
            :class="{ 'is-active': t.key === tab }"
            :aria-selected="t.key === tab"
            :aria-controls="`${uid}-panel`"
            :tabindex="t.key === tab ? 0 : -1"
            @click="tab = t.key"
            @keydown="onTabKey($event, i)"
          >
            {{ t.label }}
          </button>
        </div>

        <div
          :id="`${uid}-panel`"
          class="lead-panel"
          role="tabpanel"
          :aria-labelledby="`${uid}-${tab}-tab`"
        >
          <!-- Состояние успеха -->
          <div
            v-if="success"
            ref="doneEl"
            class="lead-done"
            role="status"
            tabindex="-1"
          >
            <span class="lead-done-icon" aria-hidden="true">
              <UIcon name="i-lucide-check" class="h-6 w-6" />
            </span>
            <p class="lead-done-title">{{ sentTitle }}</p>
            <p class="lead-done-text">{{ sentText }}</p>
            <NuxtLink to="/#portfolio-grid" class="link-arrow">Пока посмотрите проекты</NuxtLink>
          </div>

          <form
            v-else
            class="lead-form"
            novalidate
            @submit.prevent="onSubmit"
          >
            <div class="lead-fields">
              <!-- Имя и телефон — общие для обеих вкладок -->
              <div class="lead-row">
                <div class="lead-field">
                  <label class="lead-label" for="lead-name">Имя*</label>
                  <div class="lead-control">
                    <input
                      id="lead-name"
                      v-model="form.name"
                      type="text"
                      class="lead-input"
                      :class="{ 'is-invalid': invalid('name') }"
                      placeholder="Как к вам обращаться"
                      autocomplete="name"
                      :aria-invalid="invalid('name')"
                      :aria-describedby="describedBy('lead-name', 'name')"
                    />
                  </div>
                  <p v-if="errors.name" id="lead-name-error" class="lead-error-text">{{ errors.name }}</p>
                </div>

                <div class="lead-field">
                  <label class="lead-label" for="lead-phone">Телефон*</label>
                  <div class="lead-control">
                    <input
                      id="lead-phone"
                      v-model="form.phone"
                      type="tel"
                      inputmode="tel"
                      class="lead-input"
                      :class="{ 'is-invalid': invalid('phone') || invalid('contact') }"
                      placeholder="+7 (900) 000-00-00"
                      autocomplete="tel"
                      :aria-invalid="invalid('phone') || invalid('contact')"
                      :aria-describedby="describedBy('lead-phone', 'phone', 'contact')"
                    />
                  </div>
                  <p
                    v-if="errors.phone || errors.contact"
                    id="lead-phone-error"
                    class="lead-error-text"
                  >
                    {{ errors.contact || errors.phone }}
                  </p>
                </div>
              </div>

              <!-- «Написать нам»: email — необязательное дополнение к телефону -->
              <div v-if="!isQuote" class="lead-row">
                <div class="lead-field">
                  <label class="lead-label" for="lead-email">Email</label>
                  <div class="lead-control">
                    <input
                      id="lead-email"
                      v-model="form.email"
                      type="email"
                      inputmode="email"
                      class="lead-input"
                      :class="{ 'is-invalid': invalid('email') }"
                      placeholder="you@example.com"
                      autocomplete="email"
                      :aria-invalid="invalid('email')"
                      :aria-describedby="describedBy('lead-email', 'email')"
                    />
                  </div>
                  <p v-if="errors.email" id="lead-email-error" class="lead-error-text">{{ errors.email }}</p>
                </div>
              </div>

              <!-- «Рассчитать стоимость»: уточнения по проекту -->
              <template v-else>
                <div class="lead-row">
                  <div v-if="serviceOptions.length" class="lead-field">
                    <label class="lead-label" for="lead-service">Интересует услуга</label>
                    <div class="lead-control">
                      <select
                        id="lead-service"
                        v-model="form.service"
                        class="lead-input lead-select"
                        :class="{ 'is-placeholder': form.service === '' }"
                        :aria-invalid="invalid('service')"
                        :aria-describedby="describedBy('lead-service', 'service')"
                      >
                        <option :value="''" disabled>Выберите услугу</option>
                        <option v-for="opt in serviceOptions" :key="opt.value" :value="opt.value">
                          {{ opt.label }}
                        </option>
                      </select>
                    </div>
                    <p v-if="errors.service" id="lead-service-error" class="lead-error-text">{{ errors.service }}</p>
                  </div>

                  <div class="lead-field">
                    <label class="lead-label" for="lead-property">Тип объекта</label>
                    <div class="lead-control">
                      <select
                        id="lead-property"
                        v-model="form.propertyType"
                        class="lead-input lead-select"
                        :class="{ 'is-placeholder': form.propertyType === '' }"
                        :aria-invalid="invalid('propertyType')"
                        :aria-describedby="describedBy('lead-property', 'propertyType')"
                      >
                        <option :value="''" disabled>Выберите тип объекта</option>
                        <option v-for="opt in PROPERTY_TYPES" :key="opt" :value="opt">{{ opt }}</option>
                      </select>
                    </div>
                    <p v-if="errors.propertyType" id="lead-property-error" class="lead-error-text">{{ errors.propertyType }}</p>
                  </div>
                </div>

                <div class="lead-row">
                  <div class="lead-field">
                    <label class="lead-label" for="lead-area">Площадь, м²</label>
                    <div class="lead-control">
                      <input
                        id="lead-area"
                        v-model="areaInput"
                        type="text"
                        inputmode="decimal"
                        class="lead-input"
                        :class="{ 'is-invalid': invalid('area') }"
                        placeholder="Например, 64"
                        :aria-invalid="invalid('area')"
                        :aria-describedby="describedBy('lead-area', 'area')"
                      />
                    </div>
                    <p v-if="errors.area" id="lead-area-error" class="lead-error-text">{{ errors.area }}</p>
                  </div>

                  <div class="lead-field">
                    <label class="lead-label" for="lead-budget">Бюджет</label>
                    <div class="lead-control">
                      <select
                        id="lead-budget"
                        v-model="form.budget"
                        class="lead-input lead-select"
                        :class="{ 'is-placeholder': form.budget === '' }"
                        :aria-invalid="invalid('budget')"
                        :aria-describedby="describedBy('lead-budget', 'budget')"
                      >
                        <option :value="''" disabled>Выберите бюджет</option>
                        <option v-for="opt in BUDGETS" :key="opt" :value="opt">{{ opt }}</option>
                      </select>
                    </div>
                    <p v-if="errors.budget" id="lead-budget-error" class="lead-error-text">{{ errors.budget }}</p>
                  </div>
                </div>

                <div class="lead-row">
                  <div class="lead-field">
                    <label class="lead-label" for="lead-timeline">Сроки</label>
                    <div class="lead-control">
                      <select
                        id="lead-timeline"
                        v-model="form.timeline"
                        class="lead-input lead-select"
                        :class="{ 'is-placeholder': form.timeline === '' }"
                        :aria-invalid="invalid('timeline')"
                        :aria-describedby="describedBy('lead-timeline', 'timeline')"
                      >
                        <option :value="''" disabled>Выберите сроки</option>
                        <option v-for="opt in TIMELINES" :key="opt" :value="opt">{{ opt }}</option>
                      </select>
                    </div>
                    <p v-if="errors.timeline" id="lead-timeline-error" class="lead-error-text">{{ errors.timeline }}</p>
                  </div>
                </div>
              </template>

              <!-- Сообщение -->
              <div class="lead-field">
                <label class="lead-label" for="lead-message">О проекте*</label>
                <div class="lead-control">
                  <textarea
                    id="lead-message"
                    v-model="form.message"
                    class="lead-input lead-textarea"
                    :class="{ 'is-invalid': invalid('message') }"
                    placeholder="Тип помещения, площадь, сроки, пожелания..."
                    :aria-invalid="invalid('message')"
                    :aria-describedby="describedBy('lead-message', 'message')"
                  />
                </div>
                <p v-if="errors.message" id="lead-message-error" class="lead-error-text">{{ errors.message }}</p>
              </div>
            </div>

            <!-- Согласие -->
            <div class="lead-field">
              <label class="lead-consent">
                <input
                  id="lead-consent"
                  v-model="form.consent"
                  type="checkbox"
                  class="lead-checkbox"
                  :class="{ 'is-invalid': invalid('consent') }"
                  :aria-invalid="invalid('consent')"
                  :aria-describedby="describedBy('lead-consent', 'consent')"
                />
                <span>
                  Согласен с
                  <NuxtLink to="/privacy" class="lead-consent-link">политикой обработки персональных данных</NuxtLink>
                </span>
              </label>
              <p v-if="errors.consent" id="lead-consent-error" class="lead-error-text">{{ errors.consent }}</p>
            </div>

            <!-- Ошибка отправки -->
            <p v-if="error" class="lead-alert" role="alert">{{ error }}</p>

            <button type="submit" class="btn-pill lead-submit" :disabled="pending">
              <span>{{ pending ? 'Отправляем...' : active.submit }}</span>
              <span class="btn-pill-orb" aria-hidden="true">
                <UIcon v-if="pending" name="i-lucide-loader-circle" class="h-4 w-4 animate-spin" />
                <svg
                  v-else
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="h-3.5 w-3.5"
                >
                  <path d="M7 17 17 7" />
                  <path d="M8 7h9v9" />
                </svg>
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lead {
  /* Отступ от фото шапки — как у референса: 40px на телефоне, 64px дальше */
  margin-top: 2.5rem;
}
@media (min-width: 768px) {
  .lead {
    margin-top: 4rem;
  }
}

/* ---------- раскладка: контакты слева, форма справа ---------- */
/* До десктопа — друг под другом: планшет держит контакты в две колонки */
.lead-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 2.5rem;
}
@media (min-width: 768px) {
  .lead-grid {
    gap: 3.75rem;
  }
}
@media (min-width: 1200px) {
  .lead-grid {
    /* Ширина колонок — как у референса: 413 и 803px в контейнере 1280 */
    grid-template-columns: minmax(0, 413fr) minmax(0, 803fr);
    column-gap: 4rem;
  }
}

.lead-body {
  min-width: 0;
}

/* ---------- контакты ---------- */
.lead-info {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
@media (min-width: 768px) {
  .lead-info {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2.5rem;
  }
}
@media (min-width: 1200px) {
  .lead-info {
    display: flex;
    gap: 4rem;
  }
}
.lead-info-item {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.lead-info-label {
  margin: 0;
  font-size: 1.25rem; /* 20px */
  font-weight: 500;
  line-height: 1.4;
  text-transform: uppercase;
  color: var(--ct-muted, var(--color-ink-muted));
}
.lead-info-value {
  margin: 0;
  font-size: 1.25rem; /* 20px — телефон */
  font-weight: 600;
  line-height: 1.33;
  overflow-wrap: anywhere;
  color: var(--color-ink);
}
@media (min-width: 768px) {
  .lead-info-value {
    font-size: 1.375rem; /* 22px — планшет */
  }
}
@media (min-width: 1200px) {
  .lead-info-value {
    font-size: 1.5rem; /* 24px */
  }
}
.lead-info-link {
  color: inherit;
  text-decoration: none;
  transition: opacity var(--duration-fast) var(--ease-premium);
}
.lead-info-link:hover {
  opacity: 0.7;
}
.lead-info-link + .lead-info-link {
  margin-left: 1.5rem;
}

/* ---------- вкладки ---------- */
/* Кегль — как у «say hello» / «get a quote»: 20 → 28 → 32px. Длинные подписи
   переносятся: между строками 16px */
.lead-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem 1.25rem;
}
@media (min-width: 768px) {
  .lead-tabs {
    column-gap: 3rem; /* 48px */
  }
}
.lead-tab {
  position: relative;
  margin: 0;
  padding: 0 0 0.25rem; /* 4px под подписью — линия */
  border: 0;
  background: none;
  cursor: pointer;
  font-family: inherit;
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.25;
  text-transform: uppercase;
  color: var(--ct-muted, var(--color-ink-muted));
  transition: color var(--duration-base) var(--ease-premium);
}
@media (min-width: 768px) {
  .lead-tab {
    font-size: 1.75rem;
  }
}
@media (min-width: 1200px) {
  .lead-tab {
    font-size: 2rem;
  }
}
.lead-tab::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  height: 0.25rem;
  background-color: var(--color-ink);
  opacity: 0;
  transition: opacity var(--duration-base) var(--ease-premium);
}
.lead-tab:hover,
.lead-tab.is-active {
  color: var(--color-ink);
}
.lead-tab.is-active::after {
  opacity: 1;
}
.lead-tab:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 4px;
}

.lead-panel {
  margin-top: 2.5rem; /* 40px — от вкладок до полей */
}

/* ---------- форма ---------- */
.lead-form {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.lead-fields {
  display: flex;
  flex-direction: column;
  gap: 1.25rem; /* 20px — телефон */
  width: 100%;
}
@media (min-width: 768px) {
  .lead-fields {
    gap: 3.75rem; /* 60px */
  }
}

/* Пара полей в строку; на телефоне — друг под другом */
.lead-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}
@media (min-width: 640px) {
  .lead-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2.625rem; /* 42px */
  }
}

.lead-field {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.lead-label {
  margin-bottom: 1.25rem; /* 20px — от подписи до поля */
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.5;
  text-transform: uppercase;
  color: var(--ct-muted, var(--color-ink-muted));
  cursor: pointer;
}

/* Поле — текст 24px на линии: без рамки и фона. Линия — цветом приглушённого
   текста: обычная hairline (line) на креме слишком бледная, чтобы читаться
   как граница поля */
.lead-control {
  position: relative;
}
.lead-input {
  display: block;
  width: 100%;
  padding: 0 0 0.75rem; /* 12px — от текста до линии */
  border: 0;
  border-bottom: 1px solid var(--color-ink-muted);
  border-radius: 0;
  background-color: transparent;
  font-family: inherit;
  font-size: 1.5rem; /* 24px */
  font-weight: 500;
  line-height: 1.33;
  color: var(--color-ink);
  transition:
    border-color var(--duration-base) var(--ease-premium),
    box-shadow var(--duration-base) var(--ease-premium);
}
.lead-input::placeholder {
  color: var(--ct-muted, var(--color-ink-muted));
  opacity: 1;
}
/* Фокус: у поля нет рамки — линия темнеет и утолщается */
.lead-input:focus {
  outline: none;
  border-bottom-color: var(--color-ink);
  box-shadow: 0 1px 0 var(--color-ink);
}
.lead-input.is-invalid {
  border-bottom-color: var(--color-error);
}
.lead-input.is-invalid:focus {
  box-shadow: 0 1px 0 var(--color-error);
}

.lead-textarea {
  min-height: 10rem; /* 160px */
  resize: vertical;
}

/* Список — как поле, со стрелкой на правом конце линии. Пока ничего не
   выбрано, подпись варианта-заглушки приглушена, как плейсхолдер */
.lead-select {
  appearance: none;
  padding-right: 2.5rem;
  cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237d7162' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.25rem center;
  background-size: 1.25rem;
}
.lead-select.is-placeholder {
  color: var(--ct-muted, var(--color-ink-muted));
}

.lead-error-text {
  margin: 0.5rem 0 0;
  font-size: 0.875rem;
  line-height: 1.4;
  color: var(--color-error);
}

/* ---------- согласие ---------- */
.lead-form > .lead-field {
  margin-top: 1.25rem;
}
@media (min-width: 768px) {
  .lead-form > .lead-field {
    margin-top: 2rem;
  }
}
.lead-consent {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--ct-muted, var(--color-ink-muted));
  cursor: pointer;
}
.lead-consent-link {
  color: var(--color-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color var(--duration-fast) var(--ease-premium);
}
.lead-consent-link:hover {
  color: var(--color-accent-deep);
}

/* Чекбокс 18px — квадрат с тонкой линией, заливка при выборе */
.lead-checkbox {
  appearance: none;
  flex-shrink: 0;
  width: 1.125rem;
  height: 1.125rem;
  margin: 0.1875rem 0 0; /* выровнен по первой строке текста */
  border: 1px solid var(--color-ink-muted);
  border-radius: 2px;
  background-color: var(--color-canvas);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-premium),
    border-color var(--duration-fast) var(--ease-premium);
}
.lead-checkbox:checked {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23f6f1e7' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E");
  background-size: 0.75rem;
  background-position: center;
  background-repeat: no-repeat;
}
.lead-checkbox:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 2px;
}
.lead-checkbox.is-invalid {
  border-color: var(--color-error);
}

/* ---------- отправка ---------- */
.lead-alert {
  max-width: 100%;
  margin: 1.5rem 0 0;
  padding-left: 1rem;
  border-left: 2px solid var(--color-error);
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--color-error);
}

/* Кнопка — 56px, как у референса; подпись слева, орб-стрелка справа */
.lead-submit {
  min-height: 3.5rem;
  margin-top: 1.5rem;
  padding-inline: 2rem 0.5rem;
  font-size: 1rem;
}
@media (min-width: 768px) {
  .lead-submit {
    margin-top: 2.5rem;
  }
}
.lead-submit:disabled {
  cursor: wait;
  opacity: 0.65;
  transform: none;
}
.lead-micro {
  margin: 0.75rem 0 0;
  font-size: var(--text-small);
  line-height: 1.5;
  color: var(--ct-muted, var(--color-ink-muted));
}

/* ---------- состояние успеха ---------- */
.lead-done {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-block: 0.5rem;
}
.lead-done:focus {
  outline: none;
}
.lead-done-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  border: 1px solid var(--color-ink);
  border-radius: 50%;
  color: var(--color-ink);
}
.lead-done-title {
  margin: 1.5rem 0 0;
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  color: var(--color-ink);
}
.lead-done-text {
  max-width: 34rem;
  margin: 0.75rem 0 0;
  font-size: 1.25rem;
  line-height: 1.4;
  color: var(--ct-muted, var(--color-ink-muted));
}
.lead-done .link-arrow {
  margin-top: 1.5rem;
  font-size: 1.25rem;
}
</style>
