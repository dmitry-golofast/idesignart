<script setup lang="ts">
import { ref } from 'vue'

/**
 * ContactsFaq — «Вопросы и ответы» страницы контактов.
 *
 * Оформление — как блок «Question and answer» на референсе
 * (primedecor.framer.website, /contact): тёмная секция на всю ширину, по
 * центру — подпись в скобках и крупный заголовок капсом, ниже — карточки
 * с номером (01), вопросом и квадратной кнопкой-стрелкой. Первая карточка
 * открыта; остальные раскрываются независимо — открыть можно несколько
 * сразу, как у референса.
 *
 * Кнопка — весь ряд карточки (номер, вопрос, стрелка). Закрытый ответ
 * скрыт с экрана и от читалок (visibility + inert), но остаётся в разметке:
 * высота карточки раскрывается плавно (grid-template-rows).
 * Вопросы приходят со страницы — из CMS или значения по умолчанию.
 */
interface FaqItem {
  question: string
  answer: string
  id?: string | null
}

const props = defineProps<{
  title: string
  items: FaqItem[]
}>()

const uid = useId()

// По умолчанию открыт первый вопрос — как у референса
const openIndexes = ref<number[]>(props.items.length ? [0] : [])
const isOpen = (index: number) => openIndexes.value.includes(index)

function toggle(index: number) {
  openIndexes.value = isOpen(index)
    ? openIndexes.value.filter(i => i !== index)
    : [...openIndexes.value, index]
}

const pad = (index: number) => String(index + 1).padStart(2, '0')
</script>

<template>
  <section class="faq" :aria-labelledby="`${uid}-title`">
    <div class="faq-inner container-article" data-reveal>
      <div class="faq-head">
        <p class="faq-eyebrow">(FAQ)</p>
        <h2 :id="`${uid}-title`" class="faq-title">{{ title }}</h2>
      </div>

      <ul class="faq-list">
        <li
          v-for="(item, i) in items"
          :key="item.id ?? i"
          class="faq-item"
          :class="{ 'is-open': isOpen(i) }"
        >
          <h3 class="faq-heading">
            <button
              :id="`${uid}-${i}-button`"
              type="button"
              class="faq-trigger"
              :aria-expanded="isOpen(i)"
              :aria-controls="`${uid}-${i}-panel`"
              @click="toggle(i)"
            >
              <!-- Номер — визуальный порядок, не часть вопроса -->
              <span class="faq-num" aria-hidden="true">({{ pad(i) }})</span>
              <span class="faq-q-row">
                <span class="faq-q">{{ item.question }}</span>
                <span class="faq-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M12 19V5" />
                    <path d="m5 12 7-7 7 7" />
                  </svg>
                </span>
              </span>
            </button>
          </h3>

          <div
            :id="`${uid}-${i}-panel`"
            class="faq-answer"
            role="region"
            :aria-labelledby="`${uid}-${i}-button`"
            :inert="!isOpen(i)"
          >
            <div class="faq-answer-clip">
              <p class="faq-answer-text">{{ item.answer }}</p>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.faq {
  /* Отступ от формы — как нижний отступ секции контактов у референса */
  margin-top: 3.75rem; /* 60px */
  padding-block: 3.75rem; /* 60px */
  background-color: var(--color-espresso);
  color: #f6f1e7;
  /* Карточка — светлее фона секции, как #1b1b1b на чёрном у референса.
     Приглушённый текст — с запасом по контрасту на карточке: 6:1 и выше,
     хватает и мелкому кеглю на телефоне */
  --faq-card: #3a3027;
  --faq-cream: #fdfaf3;
  --faq-dim: rgba(246, 241, 231, 0.72);
  --faq-muted: rgba(246, 241, 231, 0.68);
  /* Кнопка-стрелка — бронза: тёплый акцент, которым светятся тёмные главы
     сайта («Наши работы», «Как мы работаем») */
  --faq-bronze: rgb(196 150 102);
}
@media (min-width: 768px) {
  .faq {
    margin-top: 5rem; /* 80px */
    padding-block: 6.25rem; /* 100px */
  }
}
@media (min-width: 1200px) {
  .faq {
    margin-top: 7.5rem; /* 120px */
    padding-block: 7.5rem; /* 120px */
  }
}

.faq-inner {
  display: flex;
  flex-direction: column;
  gap: 2.5rem; /* 40px — телефон */
}
@media (min-width: 768px) {
  .faq-inner {
    gap: 5.25rem; /* 84px */
  }
}

/* ---------- подпись и заголовок ---------- */
.faq-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem; /* 10px */
}
.faq-eyebrow {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  text-transform: uppercase;
  text-align: center;
  color: var(--faq-cream);
}
/* Кегль — как у «Question and answer»: 44 → 60 → 80px, капсом */
.faq-title {
  margin: 0;
  font-size: 2.75rem;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  text-align: center;
  color: var(--faq-cream);
}
@media (min-width: 768px) {
  .faq-title {
    font-size: 3.75rem;
  }
}
@media (min-width: 1200px) {
  .faq-title {
    font-size: 5rem;
  }
}

/* ---------- карточки ---------- */
.faq-list {
  display: flex;
  flex-direction: column;
  gap: 7px; /* фон секции между карточками читается тонкой линией */
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Колонка номера задаёт отступ и для ответа — он стоит под вопросом.
   Телефон и планшет: номер 56px и промежуток 16px. Десктоп — как у
   референса: 236px от края карточки до вопроса (24 подложка + 56 номер +
   180 воздуха) */
.faq-item {
  --num-col: 3.5rem;
  --col-gap: 1rem;
  --icon: 2.5rem; /* 40px */
  padding: 1rem;
  background-color: var(--faq-card);
}
@media (min-width: 768px) {
  .faq-item {
    padding: 1.5rem; /* 24px — воздух в карточке как на десктопе */
  }
}
@media (min-width: 1200px) {
  .faq-item {
    --num-col: 14.75rem;
    --col-gap: 0rem;
    --icon: 2.75rem; /* 44px */
  }
}

.faq-heading {
  margin: 0;
  font-size: inherit;
  font-weight: inherit;
  letter-spacing: normal;
}
.faq-trigger {
  display: grid;
  grid-template-columns: var(--num-col) minmax(0, 1fr);
  column-gap: var(--col-gap);
  align-items: start;
  width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  color: inherit;
  font-family: inherit;
  text-align: left;
}
.faq-trigger:focus-visible {
  outline: 2px solid var(--faq-cream);
  outline-offset: 0.5rem;
}

/* Кегли — как у референса: номер 20 → 22 → 24px, вопрос 20 → 28 → 32px */
.faq-num {
  font-size: 1.25rem; /* 20px */
  font-weight: 600;
  line-height: 1.33;
  color: var(--faq-dim);
  transition: color var(--duration-base) var(--ease-premium);
}
.faq-q {
  font-size: 1.25rem; /* 20px */
  font-weight: 500;
  line-height: 1.25;
  color: var(--faq-dim);
  transition: color var(--duration-base) var(--ease-premium);
}
@media (min-width: 768px) {
  .faq-num {
    font-size: 1.375rem; /* 22px */
  }
  .faq-q {
    font-size: 1.75rem; /* 28px */
  }
}
@media (min-width: 1200px) {
  .faq-num {
    font-size: 1.5rem; /* 24px */
  }
  .faq-q {
    font-size: 2rem; /* 32px */
  }
}
.faq-trigger:hover .faq-num,
.faq-trigger:hover .faq-q,
.faq-item.is-open .faq-num,
.faq-item.is-open .faq-q {
  color: var(--faq-cream);
}

/* Ряд вопроса не ниже кнопки-стрелки: ответ начинается под ним через 22px */
.faq-q-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1.25rem;
  min-height: var(--icon);
}

/* Стрелка: открыто — вверх; закрыто — поворот на 180° */
.faq-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--icon);
  height: var(--icon);
  background-color: var(--faq-bronze);
  color: var(--color-espresso);
  transition: transform var(--duration-base) var(--ease-premium);
}
.faq-icon svg {
  width: 1rem; /* 16px — телефон */
  height: 1rem;
}
@media (min-width: 768px) {
  .faq-icon svg {
    width: 1.25rem; /* 20px */
    height: 1.25rem;
  }
}
.faq-item:not(.is-open) .faq-icon {
  transform: rotate(180deg);
}

/* ---------- ответ ---------- */
/* Высота раскрывается строкой сетки 0fr → 1fr. Закрытый ответ остаётся
   видимым до конца анимации и прячется после (visibility с задержкой) */
.faq-answer {
  display: grid;
  grid-template-rows: 0fr;
  margin-left: calc(var(--num-col) + var(--col-gap));
  visibility: hidden;
  transition:
    grid-template-rows var(--duration-base) var(--ease-premium),
    visibility 0s var(--duration-base);
}
.faq-item.is-open .faq-answer {
  grid-template-rows: 1fr;
  visibility: visible;
  transition: grid-template-rows var(--duration-base) var(--ease-premium);
}
.faq-answer-clip {
  overflow: hidden;
  min-height: 0;
}
.faq-answer-text {
  max-width: 45rem; /* 720px — как у ответа у референса */
  margin: 0;
  padding-top: 1.375rem; /* 22px — от ряда вопроса */
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.5;
  color: var(--faq-muted);
  opacity: 0;
  transform: translate3d(0, 10px, 0);
  transition:
    opacity var(--duration-base) var(--ease-premium),
    transform var(--duration-base) var(--ease-premium);
}
.faq-item.is-open .faq-answer-text {
  opacity: 1;
  transform: none;
}

/* Без анимации ответ и стрелка переключаются сразу */
@media (prefers-reduced-motion: reduce) {
  .faq-answer,
  .faq-answer-text,
  .faq-icon {
    transition: none;
  }
}
</style>
