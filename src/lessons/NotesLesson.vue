<script setup lang="ts">
import { computed, ref } from 'vue'
import FretBoard from '../components/FretBoard.vue'
import LessonSection from '../components/LessonSection.vue'
import type { Mark } from '../lib/marks'
import { NATURALS, SHARP_NAMES, mod, pcOf, pretty } from '../lib/music'
import { pickOther } from '../lib/random'

const seen = ref<Mark | null>(null)
const nameOf = (midi: number) => pretty(SHARP_NAMES[mod(midi, 12)])
const show = (string: number, fret: number, midi: number) => (seen.value = { string, fret, label: nameOf(midi) })

const target = ref('G')
const guess = ref<{ mark: Mark; ok: boolean; distance: number } | null>(null)
const score = ref(0)

function answer(string: number, fret: number, midi: number) {
  if (guess.value?.ok) return
  const distance = mod(pcOf(target.value) - midi, 12)
  const ok = distance === 0
  guess.value = { ok, distance, mark: { string, fret, label: nameOf(midi), role: ok ? 'fifth' : 'wrong' } }
  if (ok) score.value++
}
function next() {
  target.value = pickOther(NATURALS, target.value)
  guess.value = null
}
const feedback = computed(() => {
  const g = guess.value
  if (!g) return '從空弦開始往右數，一格一個半音。'
  if (g.ok) return `對，這是 ${target.value}。`
  return `這格是 ${g.mark.label}，離 ${target.value} 還有 ${g.distance} 格（往右數）。`
})
</script>

<template>
  <LessonSection title="一格就是一個半音">
    <p>音樂只有 12 個音，往琴身方向每移一格就高一個半音，走 12 格會回到同名的音。點點看，聽它怎麼變高。</p>
    <FretBoard :marks="seen ? [seen] : []" @pick="show" />
    <div class="semitones" aria-label="12 個半音">
      <span v-for="n in SHARP_NAMES" :key="n" :class="{ sharp: n.length > 1 }" :data-on="seen?.label === pretty(n) || undefined">{{ pretty(n) }}</span>
    </div>
    <p class="note">E–F 和 B–C 之間只差一格，其他相鄰的白鍵音都差兩格。記住這兩個例外，就能從空弦推算出任何一格的音名。</p>
  </LessonSection>

  <LessonSection title="練習：在指板上找音">
    <p class="prompt">找出任何一個 <strong>{{ target }}</strong><span class="score">答對 {{ score }} 題</span></p>
    <FretBoard :marks="guess ? [guess.mark] : []" @pick="answer" />
    <div class="row" aria-live="polite">
      <p>{{ feedback }}</p>
      <button v-if="guess?.ok" type="button" class="button" @click="next">下一題</button>
    </div>
  </LessonSection>
</template>
