<script setup lang="ts">
defineProps<{ seventh?: boolean }>()
</script>

<template>
  <ul class="legend">
    <li><i class="dot root" />根音</li>
    <li><i class="dot third" />三音</li>
    <li><i class="dot fifth" />五音</li>
    <li v-if="seventh"><i class="dot seventh" />七音</li>
  </ul>
</template>
