<script setup lang="ts">
// Layout по умолчанию: Header + page + Footer
// Settings тянем один раз — нужны в шапке и подвале
const { data: settings } = useSettings()
</script>

<template>
  <!-- app-shell — корень, к которому привязана шапка, когда лежит поверх
       фото-hero первого экрана (AppHeader.vue, HeroSection.vue) -->
  <div class="app-shell relative flex min-h-screen flex-col">
    <AppHeader :settings="settings" />
    <main class="flex-1">
      <slot />
    </main>
    <AppFooter :settings="settings" />
  </div>
</template>
