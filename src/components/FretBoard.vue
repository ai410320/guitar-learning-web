<script setup lang="ts">
import { computed } from 'vue'
import { pluck } from '../lib/audio'
import { FRETS, type Mark } from '../lib/marks'
import { OPEN_MIDI, SHARP_NAMES, mod, pretty } from '../lib/music'

/** 可點的指板。最上排是第 1 弦（最細），和六線譜方向一致。 */
const { marks = [], strings = [5, 4, 3, 2, 1, 0] } = defineProps<{ marks?: Mark[]; strings?: number[] }>()
const emit = defineEmits<{ pick: [string: number, fret: number, midi: number] }>()

const INLAYS = [3, 5, 7, 9, 12]

const rows = computed(() => {
  const byCell = new Map(marks.map((m) => [`${m.string}-${m.fret}`, m]))
  return strings.map((string) => ({
    string,
    gauge: `${1 + (5 - string) * 0.5}px`,
    cells: Array.from({ length: FRETS + 1 }, (_, fret) => {
      const midi = OPEN_MIDI[string] + fret
      const mark = byCell.get(`${string}-${fret}`)
      const place = `第 ${6 - string} 弦${fret === 0 ? '空弦' : `第 ${fret} 格`}`
      return { fret, midi, mark, label: mark ? `${place}，${mark.label}` : place }
    }),
  }))
})

function press(string: number, fret: number, midi: number) {
  pluck(midi)
  emit('pick', string, fret, midi)
}
</script>

<template>
  <div class="scroll-x" tabindex="0" role="group" aria-label="吉他指板，點格子會發出聲音">
    <div class="fretboard">
      <div v-for="row in rows" :key="row.string" class="fret-row" :style="{ '--gauge': row.gauge }">
        <button
          v-for="cell in row.cells"
          :key="cell.fret"
          type="button"
          class="fret"
          :class="{ open: cell.fret === 0 }"
          :aria-label="cell.label"
          @click="press(row.string, cell.fret, cell.midi)"
        >
          <span v-if="cell.mark" class="dot" :class="cell.mark.role ?? 'plain'">{{ cell.mark.label }}</span>
          <span v-else-if="cell.fret === 0" class="open-name">{{ pretty(SHARP_NAMES[mod(cell.midi, 12)]) }}</span>
        </button>
      </div>
      <div class="fret-row numbers" aria-hidden="true">
        <span>空弦</span>
        <span v-for="f in FRETS" :key="f" :class="{ inlay: INLAYS.includes(f) }">{{ f }}</span>
      </div>
    </div>
  </div>
</template>
