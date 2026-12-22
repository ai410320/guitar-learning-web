<script setup lang="ts">
const { min = 40, max = 180 } = defineProps<{ min?: number; max?: number }>()
const bpm = defineModel<number>({ required: true })
</script>

<template>
  <label class="tempo">
    <span>速度</span>
    <input v-model.number="bpm" type="range" :min="min" :max="max" />
    <output>{{ bpm }} BPM</output>
  </label>
</template>
