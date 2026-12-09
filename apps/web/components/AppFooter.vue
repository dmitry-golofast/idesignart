<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

/**
 * AppFooter — подвал (редизайн v3, язык ayocin).
 * Тёмная эспрессо-панель. Верхний ряд — бренд слева и подписка на рассылку
 * справа (как (CONTACT) | (SUBSCRIBE) у primedecor): caps-заголовок, поле
 * email без рамки, тонкая линия снизу и стрелка на правом конце линии.
 * Ниже — колонки с caps-заголовками (услуги, навигация по студии, крупный
 * email как центральный контакт), внизу — copyright, политика и gold-чип.
 * Колонка «Услуги» — те же featured-услуги из CMS, что в блоке «Чем мы
 * можем помочь» (статичный список — фолбэк).
 */

interface SettingsData {
  brand?: { name?: string | null, tagline?: string | null }
  contacts?: { email?: string | null, phone?: string | null, whatsapp?: string | null, telegram?: string | null, instagram?: string | null, address?: string | null }
}

const props = defineProps<{ settings?: SettingsData }>()
const config = useRuntimeConfig()

const brand = computed(() => props.settings?.brand?.name || 'idesignart')
const tagline = computed(() => props.settings?.brand?.tagline || 'Дизайн интерьера и 3D-визуализация')
// Контакты из Settings; фолбэк — public-конфиг (env), чтобы футер не оставался
// пустым, пока глобал «Настройки» не заполнен в админке
const contacts = computed(() => ({
  email: props.settings?.contacts?.email || (config.public.email as string) || '',
  phone: props.settings?.contacts?.phone || (config.public.phone as string) || '',
  whatsapp: props.settings?.contacts?.whatsapp || (config.public.whatsapp as string) || '',
  telegram: props.settings?.contacts?.telegram || (config.public.telegram as string) || '',
  address: props.settings?.contacts?.address || '',
}))

const year = new Date().getFullYear()

// Услуги — тот же список, что показывает блок «Чем мы можем помочь»
// на главной: опубликованные featured-услуги из CMS, по порядку order
// (useFetch дедуплицируется по ключу с запросом этого блока).
// Пока CMS пуст — статичный фолбэк, как DEFAULT_NAV в шапке.
const DEFAULT_SERVICE_LINKS = [
  { label: 'Дизайн квартиры', to: '/services/apartment-design' },
  { label: 'Дизайн офиса', to: '/services/office-design' },
  { label: '3D-визуализация', to: '/services/3d-visualization' },
  { label: 'Планировочные решения', to: '/services/space-planning' },
  { label: 'Авторский надзор', to: '/services/author-supervision' },
]

const { data: servicesData } = useServices({ featuredOnly: true })
const serviceLinks = computed(() => {
  const docs = servicesData.value?.docs ?? []
  const links = docs
    .filter(s => s.title && s.slug)
    .map(s => ({ label: s.title as string, to: `/services/${s.slug}` }))
  return links.length > 0 ? links : DEFAULT_SERVICE_LINKS
})

const studioLinks = [
  { label: 'Портфолио', to: '/#portfolio-grid' },
  { label: 'О нас', to: '/about' },
  { label: 'Процесс работы', to: '/#process-steps' },
  { label: 'Блог', to: '/blog' },
  { label: 'Контакты', to: '/#contact-form' },
]

const whatsappUrl = computed(() =>
  contacts.value.whatsapp
    ? `https://wa.me/${contacts.value.whatsapp}`
    : '',
)
const telegramUrl = computed(() =>
  contacts.value.telegram
    ? `https://t.me/${contacts.value.telegram}`
    : '',
)

// Подписка на рассылку: уходит в Payload (коллекция subscriptions) с
// источником «Footer»
const { email, pending, success, message, error, submit } = useSubscribeForm('footer')

// Строка успеха. После отправки поле и стрелка исчезают — фокус
// переносится на неё, чтобы Tab продолжил с этого места, а не с начала
// страницы
const doneEl = ref<HTMLElement | null>(null)

async function onSubscribe() {
  const ok = await submit()
  if (!ok) return
  await nextTick()
  doneEl.value?.focus({ preventScroll: true })
}
</script>

<template>
  <footer class="ft bg-espresso text-[#f6f1e7]">
    <div class="container-app pt-16 pb-8 lg:pt-24">
      <!-- Верхний ряд: бренд слева, подписка справа — как (CONTACT) |
           (SUBSCRIBE) в референсе -->
      <div class="grid gap-12 lg:grid-cols-2 lg:gap-8">
        <!-- Бренд + описание + соцсети -->
        <div>
          <div class="font-display text-2xl font-extrabold tracking-tight">{{ brand }}</div>
          <p class="mt-3 max-w-xs text-base leading-relaxed text-[#f6f1e7]/60">
            {{ tagline }}
          </p>
          <ul v-if="whatsappUrl || telegramUrl" class="mt-8 space-y-2.5">
            <li v-if="whatsappUrl">
              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="ft-link"
              >WhatsApp <span aria-hidden="true" class="text-[#f6f1e7]/40">↗</span></a>
            </li>
            <li v-if="telegramUrl">
              <a
                :href="telegramUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="ft-link"
              >Telegram <span aria-hidden="true" class="text-[#f6f1e7]/40">↗</span></a>
            </li>
          </ul>
        </div>

        <!-- Подписка на рассылку: поле под caps-заголовком, стрелка на конце
             линии. Согласие даёт сама отправка — примечание под полем -->
        <section aria-labelledby="ft-sub-title">
          <h3 id="ft-sub-title" class="ft-col-title">Подписаться</h3>

          <div class="ft-sub">
            <!-- Поле и строка успеха — одна ячейка сетки. Строка успеха
                 всегда в DOM: читалка объявляет изменение текста в уже
                 существующем регионе, а не появление нового -->
            <div class="ft-sub-body">
              <p
                ref="doneEl"
                class="ft-sub-done"
                :class="{ 'is-done': success }"
                role="status"
                tabindex="-1"
              >
                <UIcon
                  v-if="success"
                  name="i-lucide-check"
                  class="h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <span>{{ message }}</span>
              </p>

              <form v-if="!success" novalidate @submit.prevent="onSubscribe">
                <label class="sr-only" for="ft-sub-email">Ваш email</label>
                <div class="ft-sub-field">
                  <input
                    id="ft-sub-email"
                    v-model="email"
                    type="email"
                    inputmode="email"
                    autocomplete="email"
                    class="ft-sub-input"
                    placeholder="Ваш email"
                    :disabled="pending"
                    :aria-invalid="Boolean(error)"
                    :aria-describedby="error ? 'ft-sub-error' : 'ft-sub-note'"
                  />
                  <button
                    type="submit"
                    class="ft-sub-go"
                    :disabled="pending"
                    aria-label="Подписаться"
                  >
                    <UIcon v-if="pending" name="i-lucide-loader-circle" class="h-5 w-5 animate-spin" />
                    <svg
                      v-else
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      class="h-5 w-5"
                      aria-hidden="true"
                    >
                      <path d="M4 12h16" />
                      <path d="m14 6 6 6-6 6" />
                    </svg>
                  </button>
                </div>
              </form>
            </div>

            <!-- Строка под линией: примечание о согласии держит место всегда,
                 а при ошибке сообщение встаёт на него поверх. Высота блока
                 не меняется ни в одном состоянии и ни на какой ширине -->
            <div class="ft-sub-slot">
              <p
                v-if="error"
                id="ft-sub-error"
                class="ft-sub-msg"
                role="alert"
              >
                {{ error }}
              </p>
              <p
                id="ft-sub-note"
                class="ft-sub-note"
                :class="{ 'is-hidden': Boolean(error) }"
                :aria-hidden="Boolean(error)"
              >
                Подписываясь, вы соглашаетесь с
                <NuxtLink to="/privacy" class="ft-sub-link">политикой обработки персональных данных</NuxtLink>.
              </p>
            </div>
          </div>
        </section>
      </div>

      <div class="mt-16 grid gap-12 lg:mt-20 lg:grid-cols-[1fr_1fr_1.4fr] lg:gap-8">
        <!-- Услуги -->
        <nav aria-label="Услуги в подвале">
          <h3 class="ft-col-title">Услуги</h3>
          <ul class="space-y-2.5">
            <li v-for="link in serviceLinks" :key="link.to">
              <NuxtLink :to="link.to" class="ft-link">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <!-- Студия -->
        <nav aria-label="Навигация в подвале">
          <h3 class="ft-col-title">Студия</h3>
          <ul class="space-y-2.5">
            <li v-for="link in studioLinks" :key="link.to">
              <NuxtLink :to="link.to" class="ft-link">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <!-- Контакты: крупный email как у ayocin -->
        <div>
          <h3 class="ft-col-title">Контакты</h3>
          <a
            v-if="contacts.email"
            :href="`mailto:${contacts.email}`"
            class="mt-2 block font-display text-[clamp(1.375rem,2vw,1.875rem)] font-semibold tracking-tight text-[#f6f1e7] no-underline transition-opacity hover:opacity-75"
          >
            {{ contacts.email }}
          </a>
          <ul class="mt-5 space-y-2.5 text-base text-[#f6f1e7]/60">
            <li v-if="contacts.phone">
              <a :href="`tel:${contacts.phone}`" class="ft-link text-[#f6f1e7]/60!">{{ contacts.phone }}</a>
            </li>
            <li v-if="contacts.address" class="pt-1 leading-relaxed">
              {{ contacts.address }}
            </li>
          </ul>
        </div>
      </div>

      <!-- Нижняя строка -->
      <div class="mt-16 flex flex-col items-start justify-between gap-5 border-t border-[#f6f1e7]/12 pt-6 text-sm text-[#f6f1e7]/45 sm:flex-row sm:items-center">
        <p>© {{ year }} {{ brand }}. Все права защищены.</p>
        <NuxtLink to="/privacy" class="transition-colors hover:text-[#f6f1e7]">
          Политика конфиденциальности
        </NuxtLink>
        <span class="chip-outline border-[#e0b73f]/70! text-[#e0b73f]!">{{ brand }} — дизайн интерьеров</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
/* Caps-заголовки колонок — muted, как у ayocin (INSIDER CIRCLE / CONTACT / …) */
.ft-col-title {
  margin-bottom: 1.25rem;
  font-size: 0.75rem; /* 12px */
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(246, 241, 231, 0.45);
}

.ft-link {
  font-size: 1.0625rem; /* 17px — как пункты меню в шапке */
  color: rgba(246, 241, 231, 0.72);
  text-decoration: none;
  transition: color var(--duration-base) var(--ease-premium);
}

.ft-link:hover {
  color: #f6f1e7;
}

/* ---------- подписка ---------- */
/* Поле без рамки на тонкой линии; стрелка — на правом конце линии (как
   (SUBSCRIBE) у primedecor). Линия ярчеет, когда поле в фокусе: у поля
   нет рамки, и это единственный индикатор фокуса */
.ft-sub-field {
  display: flex;
  align-items: center;
  border-bottom: 1px solid rgba(246, 241, 231, 0.34);
  transition: border-color var(--duration-base) var(--ease-premium);
}
.ft-sub-field:focus-within {
  border-color: rgba(246, 241, 231, 0.92);
}

/* Строка 56px: текст поля и стрелка стоят по центру между заголовком
   и линией */
.ft-sub-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 3.5rem;
  padding: 0;
  border: 0;
  outline: none;
  background: none;
  caret-color: #f6f1e7;
  font-family: inherit;
  font-size: 1.0625rem; /* 17px — как пункты меню в шапке */
  font-weight: 500;
  color: #f6f1e7;
}
.ft-sub-input::placeholder {
  color: rgba(246, 241, 231, 0.52);
}
.ft-sub-input:disabled {
  opacity: 0.6;
}

/* Стрелка: иконка 20px в зоне нажатия 44px. Зона выходит за конец линии
   на 5px — иконка встаёт почти на самый край, как в референсе */
.ft-sub-go {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  margin-right: -0.3125rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: #f6f1e7;
  cursor: pointer;
  transition:
    transform var(--duration-base) var(--ease-premium),
    opacity var(--duration-base) var(--ease-premium);
}
.ft-sub-go:hover:not(:disabled) {
  transform: translateX(0.25rem);
}
.ft-sub-go:focus-visible {
  outline: 2px solid var(--color-gold);
  outline-offset: -2px;
}
.ft-sub-go:disabled {
  cursor: wait;
  opacity: 0.6;
}

/* Строка под линией — примечание и сообщение об ошибке в одной ячейке
   сетки: высоту всегда задаёт примечание (сколько строк оно ни займёт),
   поэтому блок не прыгает, когда появляется ошибка или приходит успех */
.ft-sub-slot {
  display: grid;
  padding-top: 0.75rem;
  font-size: var(--text-small);
  line-height: 1.5;
}
.ft-sub-slot > p {
  grid-area: 1 / 1;
  margin: 0;
}
/* Примечание скрыто, но держит место; ссылка в нём выпадает из Tab-порядка */
.ft-sub-note.is-hidden {
  visibility: hidden;
}
.ft-sub-note {
  color: rgba(246, 241, 231, 0.55);
}
.ft-sub-link {
  color: rgba(246, 241, 231, 0.8);
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color var(--duration-fast) var(--ease-premium);
}
.ft-sub-link:hover {
  color: #f6f1e7;
}
/* --color-error на эспрессо даёт меньше 4.5:1 — ошибка светлее */
.ft-sub-msg {
  color: #e8927a;
}

/* Поле и строка успеха — одна ячейка сетки (форма в DOM позже и лежит
   поверх). Строка успеха всегда в DOM — читалка объявляет изменение
   текста в существующем регионе; до успеха она пуста и невидима */
.ft-sub-body {
  display: grid;
}
.ft-sub-body > * {
  grid-area: 1 / 1;
}

/* Успех: галочка и текст на той же линии, где было поле, — высота блока
   не меняется. 56px + линия: у поля линия идёт сверх высоты строки */
.ft-sub-done {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: calc(3.5rem + 1px);
  margin: 0;
  visibility: hidden;
  font-size: 1.0625rem;
  font-weight: 500;
  color: #f6f1e7;
}
.ft-sub-done.is-done {
  visibility: visible;
  border-bottom: 1px solid rgba(246, 241, 231, 0.34);
}
/* На строку переносится фокус: вместо рамки светится линия */
.ft-sub-done:focus {
  outline: none;
}
.ft-sub-done.is-done:focus {
  border-bottom-color: var(--color-gold);
}
</style>
