<script setup lang="ts">
import { computed } from 'vue'
import { melodyRows } from '../lib/melody'
import { SHARP_NAMES, chordName, chordTones, mod, pcOf, pretty, scaleOf, toneOf } from '../lib/music'
import { STEPS, type Song } from '../lib/songs'

/** 旋律格子：橫向是時間（一格八分音符），縱向是音高 */
const { song, step } = defineProps<{ song: Song; step: number }>()
const emit = defineEmits<{ toggle: [index: number, midi: number] }>()

const total = computed(() => song.chords.length * STEPS)
const bar = computed(() => (step < 0 ? -1 : Math.floor(step / STEPS)))

/** 依目前的調與和弦決定拼法，避免 B♭ 顯示成 A♯ */
function noteName(midi: number) {
  const pc = mod(midi, 12)
  const inScale = scaleOf(song.key).find((n) => pcOf(n) === pc)
  const inChord = song.chords.flatMap(chordTones).find((t) => t.pc === pc)?.name
  return pretty(inScale ?? inChord ?? SHARP_NAMES[pc])
}

const rows = computed(() =>
  melodyRows(song)
    .reverse()
    .map((midi) => {
      const name = noteName(midi)
      const roles = song.chords.map((c) => toneOf(c, midi)?.role)
      return {
        midi,
        name,
        cells: Array.from({ length: total.value }, (_, i) => ({
          role: roles[Math.floor(i / STEPS)],
          label: `第 ${Math.floor(i / STEPS) + 1} 小節第 ${(i % STEPS) / 2 + 1} 拍 ${name}`,
        })),
      }
    }),
)
</script>

<template>
  <div class="scroll-x" tabindex="0" role="group" aria-label="旋律格子">
    <div class="roll" :style="{ '--steps': total }">
      <span class="roll-corner" />
      <span v-for="(chord, i) in song.chords" :key="i" class="roll-chord" :data-now="bar === i || undefined">{{ chordName(chord) }}</span>
      <div v-for="row in rows" :key="row.midi" class="roll-row">
        <span class="roll-name">{{ row.name }}</span>
        <button
          v-for="(cell, i) in row.cells"
          :key="i"
          type="button"
          class="cell"
          :class="cell.role"
          :aria-pressed="song.melody[i] === row.midi"
          :aria-label="cell.label"
          :data-strong="i % 4 === 0 || undefined"
          :data-bar="i % STEPS === 0 || undefined"
          :data-now="step === i || undefined"
          @click="emit('toggle', i, row.midi)"
        />
      </div>
    </div>
  </div>
</template>
