<script setup lang="ts">
import { computed } from 'vue'
import { MAJOR_KEYS, MINOR_KEYS, pcOf, pretty, type Key, type Mode } from '../lib/music'
import ChoiceGroup from './ChoiceGroup.vue'

const model = defineModel<Key>({ required: true })
const tonicsOf = (mode: Mode) => (mode === 'major' ? MAJOR_KEYS : MINOR_KEYS)

const mode = computed({
  get: () => model.value.mode,
  // 切換大小調時保留同一個主音，但換成該調慣用的拼法（例：A♭ 大調 → G♯ 小調）
  set: (m) => (model.value = { mode: m, tonic: tonicsOf(m).find((t) => pcOf(t) === pcOf(model.value.tonic))! }),
})
const tonic = computed({
  get: () => model.value.tonic,
  set: (t) => (model.value = { ...model.value, tonic: t }),
})
const MODES: { value: Mode; text: string }[] = [
  { value: 'major', text: '大調' },
  { value: 'minor', text: '小調' },
]
</script>

<template>
  <ChoiceGroup v-model="mode" label="調性" :options="MODES" />
  <ChoiceGroup v-model="tonic" label="主音" :options="tonicsOf(model.mode).map((t) => ({ value: t, text: pretty(t) }))" />
</template>
