<script setup lang="ts">
/**
 * ArticleCta — панель с заголовком, пояснением и кнопкой заявки внизу
 * страницы-«статьи» (услуга, кейс): полоса на тауп-подложке во всю ширину
 * колонки — слева заголовок и пояснение (слот), справа кнопка. На телефоне —
 * колонкой.
 *
 * На странице услуги в панели — стоимость, на странице кейса — приглашение
 * «Хотите так же?».
 *
 * Кнопки — слотом actions. По умолчанию (услуга, кейс) — одна кнопка заявки
 * (cta → to); статья блога кладёт туда две.
 */
withDefaults(
  defineProps<{
    heading: string
    /** Текст кнопки; пустой — без кнопки */
    cta?: string
    to?: string
  }>(),
  { cta: 'Оставить заявку', to: '/contacts' },
)

const headingId = useId()
</script>

<template>
  <section
    class="cta container-article"
    :aria-labelledby="headingId"
  >
    <div class="cta-panel">
      <div class="cta-info">
        <h2
          :id="headingId"
          class="cta-heading"
        >
          {{ heading }}
        </h2>
        <slot />
      </div>
      <div class="cta-actions">
        <slot name="actions">
          <NuxtLink
            v-if="cta"
            :to="to"
            class="btn-lime cta-button"
          >
            {{ cta }}
            <UIcon
              name="i-lucide-arrow-right"
              class="h-4 w-4"
              aria-hidden="true"
            />
          </NuxtLink>
        </slot>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cta {
  padding-top: var(--article-block-gap, 2.5rem);
}
.cta-panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: clamp(1.5rem, 3vw, 2.5rem);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface-alt);
}
@media (min-width: 768px) {
  .cta-panel {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
  }
}
.cta-info {
  min-width: 0;
}
.cta-heading {
  margin: 0;
  font-size: var(--article-h, 1.25rem);
  font-weight: 500;
  line-height: 1.25;
}
/* Кнопки — у правого края, прижаты к верху панели (на одной строке с
   заголовком). Не помещаются — переносятся */
.cta-actions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-self: flex-start;
}
.cta-button {
  flex: none;
}
</style>
