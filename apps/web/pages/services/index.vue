<script setup lang="ts">
/**
 * /services — концентратор услуг.
 * Ссылается на отдельные посадочные /services/[slug].
 *
 * bgImage — из CMS-блока «Сетка услуг» на главной (редактируется в одном
 * месте); использует ли его компонент — см. ServicesGrid.
 *
 * Блок — первый на странице и стоит под шапкой в потоке: передаём
 * first-screen, без собственной зоны под шапку (иначе отступ сверху
 * «накапливается» дважды, а низ композиции уходит за первый экран)
 */
useSeo({
  title: 'Услуги — дизайн интерьера и 3D-визуализация',
  description: 'Дизайн квартиры, дома, офиса. 3D-визуализация интерьера. Планировочные решения и авторский надзор.',
})

const { data: homeData } = await usePage('home')
const servicesBlock = computed(() =>
  (homeData.value?.docs?.[0]?.sections ?? []).find(s => s.blockType === 'services-grid'),
)
</script>

<template>
  <div>
    <BlocksServicesGrid title="Что мы делаем" first-screen :bg-image="servicesBlock?.bgImage" />
  </div>
</template>
