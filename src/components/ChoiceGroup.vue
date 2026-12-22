<script setup lang="ts" generic="T extends string | number">
defineProps<{ label: string; options: { value: T; text: string }[] }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="choice" role="group" :aria-label="label">
    <span class="choice-label">{{ label }}</span>
    <div class="chips">
      <button
        v-for="o in options"
        :key="o.value"
        type="button"
        class="chip"
        :aria-pressed="o.value === model"
        @click="model = o.value"
      >
        {{ o.text }}
      </button>
    </div>
  </div>
</template>
