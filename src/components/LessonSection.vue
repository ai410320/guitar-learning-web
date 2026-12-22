<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="block">
    <h2>{{ title }}</h2>
    <slot />
  </section>
</template>
