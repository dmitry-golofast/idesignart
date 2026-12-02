<script setup lang="ts">
import { computed } from 'vue'
import type { Project } from '#shared/types/payload'

/**
 * ContactForm — форма захвата лидов (редизайн v5, «офер-панель»).
 *
 * Тёмная эспрессо-панель на кремовом фоне (язык CtaBanner), две колонки.
 * Слева — обложка реального проекта из портфолио (первый featured с
 * обложкой): сверху она читается как фото, к низу градиентом уходит в
 * эспрессо панели, и на нём — оффер: eyebrow, заголовок, описание и
 * чек-лист обещаний. Справа — кремовая карточка формы. Без проектов
 * в CMS колонка остаётся на статичном ассете /images/contact/bg.webp.
 *
 * Продающие элементы: строка доступности над формой, выгода в кнопке
 * («Записаться на консультацию»), микрокопия под кнопкой, альтернативные
 * каналы под формой (WhatsApp / Telegram / телефон из глобала «Настройки»
 * или public-конфига — показываются, когда заполнены), в состоянии успеха —
 * ссылка на портфолио. При ошибке валидации фокус уходит на первое
 * невалидное поле.
 * Валидация через useLeadForm (zod), отправка в Payload (коллекция leads).
 */

const props = defineProps<{
  title?: string
  eyebrow?: string
  description?: string
  defaultService?: string
  source?: string
  /** Проект, чья обложка станет фото оффер-колонки. PageSections передаёт
   *  первый проект «Наших работ» — редактор управляет фото из блока
   *  портфолио, отдельного поля у формы в CMS нет */
  leadProject?: number
}>()

const config = useRuntimeConfig()
const payloadBase = config.public.payloadApiUrl as string

const { data: servicesData } = useServices()
const serviceOptions = computed<{ label: string, value: string | number }[]>(() =>
  (servicesData.value?.docs || []).map(s => ({
    label: s.title,
    value: s.id,
  })),
)

const { form, submit, pending, success, error, errors } = useLeadForm()

// Применяем defaults из props
if (props.defaultService) form.service = props.defaultService
if (props.source) form.source = props.source

/* ---------- продающая копирайт-подписи ----------
   У блока в CMS есть только eyebrow, title и description — остальное
   живёт здесь. Формулировки — те, что сайт уже даёт о работе студии */
const AVAILABILITY = 'Свободны для новых проектов'
const CTA_LABEL = 'Записаться на консультацию'
const MICRO_COPY = 'Бесплатно · Без обязательств · Ответим в течение рабочего дня'
const offerPoints = [
  'Ответ в течение рабочего дня',
  'Договор и фиксированная смета',
  'Работаем по городу и удалённо',
]

/* ---------- проект для оффер-колонки ----------
   Тот же запрос, что у «Наших работ» (featured, 6): ключ совпадает и
   useFetch не делает второй запрос. Берём leadProject, если он есть
   в списке; иначе — первый featured с обложкой (тот же, с которого
   стартует витрина без ручного выбора) */
const { data: projectsData } = useProjects({ featured: true, limit: 6 })
const showProject = computed<Project | null>(() => {
  const docs = (projectsData.value?.docs || []).filter(p => populated(p.coverImage)?.url)
  return docs.find(p => p.id === props.leadProject) ?? docs[0] ?? null
})
const coverUrl = computed(() => {
  const url = populated(showProject.value?.coverImage)?.url
  if (!url) return ''
  return url.startsWith('http') ? url : `${payloadBase}${url}`
})
const coverAlt = computed(
  () => populated(showProject.value?.coverImage)?.alt || showProject.value?.title || '',
)

/* ---------- альтернативные каналы: мессенджеры и телефон ----------
   Контакты из «Настроек»; фолбэк — public-конфиг (env), как в футере.
   Незаполненные не показываем */
const { data: settings } = useSettings()
const contacts = computed(() => ({
  phone: settings.value?.contacts?.phone || (config.public.phone as string) || '',
  whatsapp: settings.value?.contacts?.whatsapp || (config.public.whatsapp as string) || '',
  telegram: settings.value?.contacts?.telegram || (config.public.telegram as string) || '',
}))
const whatsappUrl = computed(() =>
  contacts.value.whatsapp
    ? `https://wa.me/${contacts.value.whatsapp}?text=${encodeURIComponent('Здравствуйте! Хочу обсудить свой проект.')}`
    : '',
)
const telegramUrl = computed(() =>
  contacts.value.telegram ? `https://t.me/${contacts.value.telegram}` : '',
)
const hasAltContacts = computed(() =>
  Boolean(whatsappUrl.value || telegramUrl.value || contacts.value.phone),
)

/* ---------- валидация: фокус на первое невалидное поле ---------- */
const FIELD_IDS: Record<string, string> = {
  name: 'lead-name',
  contact: 'lead-phone',
  phone: 'lead-phone',
  email: 'lead-email',
  message: 'lead-message',
  consent: 'lead-consent',
}
const invalid = (key: string) => Boolean(errors.value[key])
const describedBy = (id: string, ...keys: string[]) =>
  keys.some(invalid) ? `${id}-error` : undefined

async function onSubmit() {
  const ok = await submit()
  if (ok) return
  const first = Object.keys(FIELD_IDS).find(invalid)
  if (first) document.getElementById(FIELD_IDS[first]!)?.focus()
}
</script>

<template>
  <section class="cf">
    <div class="container-app">
      <div class="cf-panel" data-reveal>
        <!-- Слева: оффер под кадром реального проекта -->
        <div class="cf-offer">
          <div class="cf-offer-media">
            <!-- sizes — только префиксный синтаксис nuxt/image: до lg
                 (одна колонка) кадр во всю ширину панели -->
            <NuxtImg
              v-if="coverUrl"
              :src="coverUrl"
              :alt="coverAlt"
              sizes="lg:50vw 100vw"
              format="webp,avif"
              class="cf-offer-img"
              loading="lazy"
              decoding="async"
            />
            <img
              v-else
              src="/images/contact/bg.webp"
              alt=""
              class="cf-offer-img"
              loading="lazy"
              decoding="async"
            />
            <div class="cf-offer-shade" aria-hidden="true" />

            <!-- Плашка проекта: фото — не сток, а работа студии; ведёт в кейс -->
            <NuxtLink
              v-if="showProject"
              :to="`/portfolio/${showProject.slug}`"
              class="cf-offer-tag"
            >
              <UIcon name="i-lucide-arrow-up-right" class="h-3.5 w-3.5" aria-hidden="true" />
              <span class="cf-offer-tag-text">Проект: {{ showProject.title }}</span>
            </NuxtLink>
          </div>

          <div class="cf-offer-body">
            <h2 class="cf-title">{{ title || 'Расскажите о вашем проекте' }}</h2>
            <p class="cf-desc">
              {{ description || 'Ответим в течение рабочего дня. Консультация бесплатная и ни к чему не обязывает.' }}
            </p>
            <ul class="cf-points">
              <li v-for="point in offerPoints" :key="point" class="cf-point">
                <span class="cf-check" aria-hidden="true">
                  <UIcon name="i-lucide-check" class="h-3.5 w-3.5" />
                </span>
                <span>{{ point }}</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- Правая колонка: карточка формы -->
        <div class="cf-card-wrap">
          <div class="cf-card">
            <!-- Состояние успеха -->
            <div v-if="success" class="cf-success" role="status">
              <span class="cf-success-icon" aria-hidden="true">
                <UIcon name="i-lucide-check" class="h-6 w-6" />
              </span>
              <h3 class="cf-card-title">Заявка отправлена!</h3>
              <p class="cf-success-text">Спасибо! Свяжемся с вами в течение рабочего дня.</p>
              <NuxtLink to="/#portfolio-grid" class="link-arrow">Пока посмотрите проекты</NuxtLink>
            </div>

            <!-- Форма -->
            <form
              v-else
              class="cf-form"
              novalidate
              @submit.prevent="onSubmit"
            >
              <p class="cf-status">
                <span class="cf-status-dot" aria-hidden="true" />
                {{ AVAILABILITY }}
              </p>
              <h3 class="cf-card-title">Оставьте контакты — обсудим проект</h3>

              <div class="cf-form-fields">
                <!-- Имя -->
                <div class="cf-field">
                  <label class="cf-label" for="lead-name">Имя *</label>
                  <input
                    id="lead-name"
                    v-model="form.name"
                    type="text"
                    class="cf-input"
                    :class="{ 'is-invalid': invalid('name') }"
                    placeholder="Как к вам обращаться"
                    autocomplete="name"
                    :aria-invalid="invalid('name')"
                    :aria-describedby="describedBy('lead-name', 'name')"
                  />
                  <p v-if="errors.name" id="lead-name-error" class="cf-error">{{ errors.name }}</p>
                </div>

                <!-- Контакты: телефон + email (достаточно одного) -->
                <div class="cf-row">
                  <div class="cf-field">
                    <label class="cf-label" for="lead-phone">Телефон</label>
                    <input
                      id="lead-phone"
                      v-model="form.phone"
                      type="tel"
                      inputmode="tel"
                      class="cf-input"
                      :class="{ 'is-invalid': invalid('phone') || invalid('contact') }"
                      placeholder="+7 (900) 000-00-00"
                      autocomplete="tel"
                      :aria-invalid="invalid('phone') || invalid('contact')"
                      :aria-describedby="describedBy('lead-phone', 'phone', 'contact')"
                    />
                    <p
                      v-if="errors.phone || errors.contact"
                      id="lead-phone-error"
                      class="cf-error"
                    >
                      {{ errors.contact || errors.phone }}
                    </p>
                  </div>
                  <div class="cf-field">
                    <label class="cf-label" for="lead-email">Email</label>
                    <input
                      id="lead-email"
                      v-model="form.email"
                      type="email"
                      inputmode="email"
                      class="cf-input"
                      :class="{ 'is-invalid': invalid('email') }"
                      placeholder="you@example.com"
                      autocomplete="email"
                      :aria-invalid="invalid('email')"
                      :aria-describedby="describedBy('lead-email', 'email')"
                    />
                    <p v-if="errors.email" id="lead-email-error" class="cf-error">{{ errors.email }}</p>
                  </div>
                </div>

                <!-- Услуга -->
                <div v-if="serviceOptions.length" class="cf-field">
                  <label class="cf-label" for="lead-service">Интересует услуга</label>
                  <div class="cf-select">
                    <select id="lead-service" v-model="form.service" class="cf-input">
                      <option :value="''" disabled>Выберите услугу</option>
                      <option v-for="opt in serviceOptions" :key="opt.value" :value="opt.value">
                        {{ opt.label }}
                      </option>
                    </select>
                    <UIcon
                      name="i-lucide-chevron-down"
                      class="cf-select-icon"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <!-- Сообщение -->
                <div class="cf-field">
                  <label class="cf-label" for="lead-message">О проекте *</label>
                  <textarea
                    id="lead-message"
                    v-model="form.message"
                    class="cf-input cf-textarea"
                    :class="{ 'is-invalid': invalid('message') }"
                    rows="3"
                    placeholder="Тип помещения, площадь, сроки, пожелания..."
                    :aria-invalid="invalid('message')"
                    :aria-describedby="describedBy('lead-message', 'message')"
                  />
                  <p v-if="errors.message" id="lead-message-error" class="cf-error">{{ errors.message }}</p>
                </div>

                <!-- Согласие -->
                <div class="cf-field">
                  <label class="cf-consent">
                    <input
                      id="lead-consent"
                      v-model="form.consent"
                      type="checkbox"
                      class="cf-checkbox"
                      :aria-invalid="invalid('consent')"
                      :aria-describedby="describedBy('lead-consent', 'consent')"
                    />
                    <span>
                      Согласен с
                      <NuxtLink to="/privacy" class="cf-consent-link">политикой обработки персональных данных</NuxtLink>
                    </span>
                  </label>
                  <p v-if="errors.consent" id="lead-consent-error" class="cf-error">{{ errors.consent }}</p>
                </div>
              </div>

              <!-- Ошибка отправки -->
              <div v-if="error" class="cf-error-box" role="alert">{{ error }}</div>

              <button type="submit" class="btn-pill cf-submit" :disabled="pending">
                <span>{{ pending ? 'Отправляем...' : CTA_LABEL }}</span>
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
              <p class="cf-micro">{{ MICRO_COPY }}</p>

              <!-- Альтернативные каналы: у кого нет времени на форму -->
              <div v-if="hasAltContacts" class="cf-alt">
                <span>Удобнее написать или позвонить?</span>
                <a
                  v-if="whatsappUrl"
                  :href="whatsappUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                >WhatsApp</a>
                <a
                  v-if="telegramUrl"
                  :href="telegramUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                >Telegram</a>
                <a v-if="contacts.phone" :href="`tel:${contacts.phone}`">{{ contacts.phone }}</a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
 * Секция и офер-панель
 * ========================================================= */
.cf {
  position: relative;
  /* Зона sticky-шапки — как у полноэкранных глав: по якорю #contact-form
     панель встаёт под шапкой, а не за ней */
  padding-top: calc(var(--header-height, 76px) + clamp(1.25rem, 3vh, 2.5rem));
  padding-bottom: clamp(1.25rem, 3vh, 2.5rem);
  color: var(--color-ink);
}

.cf-panel {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  overflow: hidden;
  border-radius: var(--radius-xl);
  background-color: var(--color-espresso);
  color: #f6f1e7;
  isolation: isolate;
}

/* Тёплое свечение в тёмном поле под карточкой — глубина панели */
.cf-panel::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  background: radial-gradient(52% 64% at 76% 48%, rgba(246, 241, 231, 0.07), transparent 72%);
  pointer-events: none;
}

/* Зерно — фирменная «плёночная» текстура поверх панели (как у «Наших работ») */
.cf-panel::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 6;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E");
  opacity: 0.05;
  pointer-events: none;
}

/* ---------- слева: оффер под кадром проекта ---------- */
.cf-offer {
  position: relative;
  display: flex;
  flex-direction: column;
}

/* Широкий кадр во всю ширину колонки. Обложка кейса горизонтальная:
   «обложкой» в высокой колонке она даёт вертикальный срез стены, а так
   комната читается целиком — лишнее сверху и снизу обрезается само.
   Низ кадра градиентом растворяется в эспрессо: оффер-текст стоит
   на плотном фоне, правая кромка уходит в тёмное поле под карточкой */
.cf-offer-media {
  position: relative;
  aspect-ratio: 2.2 / 1;
  overflow: hidden;
}

.cf-offer-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 62%;
}

.cf-offer-shade {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    linear-gradient(
      to top,
      #261e17 0%,
      rgba(38, 30, 23, 0.55) 36%,
      rgba(38, 30, 23, 0) 72%
    ),
    linear-gradient(to left, #261e17 0%, rgba(38, 30, 23, 0) 16%);
  pointer-events: none;
}

.cf-offer-tag {
  position: absolute;
  top: clamp(1rem, 2vw, 1.5rem);
  left: clamp(1rem, 2vw, 1.5rem);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  max-width: calc(100% - 3rem);
  padding: 0.5rem 0.875rem;
  border-radius: var(--radius-pill);
  background-color: rgba(253, 250, 243, 0.92);
  color: var(--color-ink);
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.02em;
  text-decoration: none;
  backdrop-filter: blur(6px);
  transition:
    background-color var(--duration-fast) var(--ease-premium),
    transform var(--duration-fast) var(--ease-premium);
}
.cf-offer-tag:hover {
  background-color: #ffffff;
  transform: translateY(-1px);
}
.cf-offer-tag-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* Текст прижат к низу колонки: лишнюю высоту (её задаёт карточка формы
   или состояние успеха) занимает тёмное поле между кадром и текстом */
.cf-offer-body {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: clamp(1.5rem, 2.8vw, 3rem);
  padding-top: clamp(0.75rem, 2vh, 1.25rem);
}

/* Eyebrow с линией-тире после текста («СВЯЗАТЬСЯ ——») */
.cf-eyebrow {
  margin: 0;
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: rgba(246, 241, 231, 0.66);
}
.cf-eyebrow::after {
  content: "";
  display: inline-block;
  width: 3.5rem;
  height: 1px;
  margin-left: 1em;
  vertical-align: middle;
  background-color: currentColor;
  opacity: 0.45;
}

.cf-title {
  margin: 1.25rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.3vw, 3.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.04;
  color: #fdfaf3;
  text-wrap: balance;
}

.cf-desc {
  margin: 1.25rem 0 0;
  max-width: 36ch;
  font-size: 1.0625rem;
  line-height: 1.6;
  color: rgba(246, 241, 231, 0.75);
}

/* Чек-лист обещаний: галочка в золотом кольце (золото — только деталь) */
.cf-points {
  display: grid;
  gap: 0.75rem;
  margin: 1.75rem 0 0;
  padding: 0;
  list-style: none;
}
.cf-point {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  font-size: 1rem;
  font-weight: 500;
  color: #f6f1e7;
}
.cf-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid rgba(224, 183, 63, 0.55);
  border-radius: 50%;
  color: var(--color-gold);
}

/* ---------- справа: карточка формы ---------- */
/* Отступы держим компактными: на экране 900px высотой панель с формой
   должна помещаться целиком — кнопка и микрокопия не уходят за сгиб */
.cf-card-wrap {
  display: flex;
  align-items: center;
  padding: clamp(1.5rem, 3vw, 3rem);
}

.cf-card {
  width: 100%;
  padding: clamp(1.375rem, 2.3vw, 2.25rem);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  color: var(--color-ink);
  box-shadow: 0 32px 80px rgba(0, 0, 0, 0.35);
}

/* Строка доступности: «живая» точка + подпись */
.cf-status {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-micro);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-ink-muted);
}
.cf-status-dot {
  position: relative;
  flex-shrink: 0;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background-color: var(--color-success);
}
.cf-status-dot::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background-color: var(--color-success);
  animation: cf-pulse 2.4s var(--ease-out) infinite;
}
@keyframes cf-pulse {
  0% {
    transform: scale(1);
    opacity: 0.55;
  }
  100% {
    transform: scale(2.8);
    opacity: 0;
  }
}

.cf-card-title {
  margin: 0.75rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.25rem, 1.5vw, 1.5rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--color-ink);
}

.cf-form-fields {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1.375rem;
}

/* Телефон и email — в одну строку от sm */
.cf-row {
  display: grid;
  gap: 1rem;
}
@media (min-width: 640px) {
  .cf-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.cf-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.cf-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-ink-muted);
}

/* Поля — 48px высотой (цель касания), на подложке чуть темнее карточки */
.cf-input {
  width: 100%;
  min-height: 3rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background-color: var(--color-canvas);
  font-family: inherit;
  font-size: 1rem;
  line-height: 1.4;
  color: var(--color-ink);
  transition:
    border-color var(--duration-base) var(--ease-premium),
    background-color var(--duration-base) var(--ease-premium),
    box-shadow var(--duration-base) var(--ease-premium);
}
.cf-input::placeholder {
  color: var(--color-ink-subtle);
}
.cf-input:hover {
  border-color: var(--color-ink-subtle);
}
.cf-input:focus {
  outline: none;
  border-color: var(--color-ink);
  background-color: #ffffff;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-ink) 10%, transparent);
}
.cf-input.is-invalid {
  border-color: var(--color-error);
}
.cf-input.is-invalid:focus {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-error) 14%, transparent);
}

.cf-textarea {
  min-height: 5.75rem;
  resize: vertical;
}

.cf-select {
  position: relative;
}
.cf-select .cf-input {
  appearance: none;
  padding-right: 2.75rem;
}
.cf-select-icon {
  position: absolute;
  top: 50%;
  right: 1rem;
  width: 1rem;
  height: 1rem;
  transform: translateY(-50%);
  color: var(--color-ink-muted);
  pointer-events: none;
}

/* Согласие: чекбокс 20px — квадрат с тонкой рамкой, заливка при выборе */
.cf-consent {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--color-ink-muted);
  cursor: pointer;
}
.cf-consent-link {
  color: var(--color-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color var(--duration-fast) var(--ease-premium);
}
.cf-consent-link:hover {
  color: var(--color-accent-deep);
}

.cf-checkbox {
  appearance: none;
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  margin: 0;
  border: 1px solid var(--color-ink-subtle);
  border-radius: 6px;
  background-color: #ffffff;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-premium),
    border-color var(--duration-fast) var(--ease-premium);
}
.cf-checkbox:checked {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23f6f1e7' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E");
  background-size: 0.875rem;
  background-position: center;
  background-repeat: no-repeat;
}
.cf-checkbox:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 2px;
}

.cf-error {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--color-error);
}

.cf-error-box {
  margin-top: 1.125rem;
  padding: 0.75rem 1rem;
  border-left: 2px solid var(--color-error);
  font-size: 0.875rem;
  color: var(--color-error);
}

/* Кнопка во всю ширину карточки: подпись слева, орб-стрелка справа */
.cf-submit {
  width: 100%;
  min-height: 3.5rem;
  margin-top: 1.125rem;
  padding-inline: 1.5rem 0.625rem;
  justify-content: space-between;
  font-size: 1rem;
}
.cf-submit:disabled {
  cursor: wait;
  opacity: 0.65;
  transform: none;
}

.cf-micro {
  margin: 0.75rem 0 0;
  text-align: center;
  font-size: var(--text-small);
  line-height: 1.5;
  color: var(--color-ink-muted);
}

.cf-alt {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem 0.875rem;
  margin-top: 1.25rem;
  padding-top: 1.125rem;
  border-top: 1px solid var(--color-line);
  font-size: var(--text-small);
  color: var(--color-ink-muted);
}
.cf-alt a {
  color: var(--color-ink);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color var(--duration-fast) var(--ease-premium);
}
.cf-alt a:hover {
  color: var(--color-accent-deep);
}

/* ---------- состояние успеха ---------- */
.cf-success {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.cf-success-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  background-color: var(--color-success);
  color: #fdfaf3;
}
.cf-success-text {
  margin: 0.875rem 0 1.5rem;
  line-height: 1.6;
  color: var(--color-ink-muted);
}

/* ---------- низкие экраны (ноутбуки 1366×768) ----------
   Форма ужата так, чтобы кнопка и микрокопия оставались на первом экране */
@media (min-width: 1024px) and (max-height: 820px) {
  .cf {
    padding-top: calc(var(--header-height, 76px) + 0.75rem);
    padding-bottom: 0.75rem;
  }
  .cf-offer-media {
    aspect-ratio: 2.6 / 1;
  }
  .cf-card-wrap,
  .cf-card {
    padding: 1.5rem;
  }
  .cf-form-fields,
  .cf-row {
    gap: 0.875rem;
  }
  .cf-form-fields {
    margin-top: 1.125rem;
  }
  .cf-input {
    min-height: 2.75rem;
  }
  .cf-textarea {
    min-height: 4.5rem;
  }
  .cf-submit {
    min-height: 3rem;
    margin-top: 1rem;
  }
}

/* ---------- адаптив ---------- */
/* До lg — одна колонка: оффер (фото + текст) сверху, форма внизу
   вплотную к краям панели */
@media (max-width: 1023px) {
  .cf-panel {
    grid-template-columns: minmax(0, 1fr);
  }
  /* Кадр выше: на телефоне — 4:3, на планшете — 2:1 */
  .cf-offer-media {
    aspect-ratio: 4 / 3;
  }
  .cf-offer-shade {
    background: linear-gradient(
      to top,
      #261e17 0%,
      rgba(38, 30, 23, 0.55) 36%,
      rgba(38, 30, 23, 0) 72%
    );
  }
  .cf-card-wrap {
    padding: 0;
  }
  .cf-card {
    border-radius: 0;
    box-shadow: none;
  }
}

@media (min-width: 640px) and (max-width: 1023px) {
  .cf-offer-media {
    aspect-ratio: 2 / 1;
  }
}

/* Телефон: кнопка — подпись и орб в строку по центру, как у обычной
   пилюли. В раскладке «подпись слева, орб справа» подпись не помещается
   в строку и переносится */
@media (max-width: 639px) {
  .cf-submit {
    justify-content: center;
    gap: 0.625rem;
    padding-inline: 1rem 0.5rem;
    font-size: clamp(0.875rem, 3.9vw, 1rem);
  }
}
</style>
