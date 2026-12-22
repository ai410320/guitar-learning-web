<script setup lang="ts">
import { computed } from 'vue'
import { OPEN_MIDI, chordName, toneOf, type Chord, type Shape } from '../lib/music'

/** 直式和弦圖：左邊是第 6 弦，圓點數字是手指（1 食指 … 4 小指） */
const { chord, shape, size = 150 } = defineProps<{ chord: Chord; shape: Shape; size?: number }>()

const ROWS = 5
const GAP = 22
const LEFT = 30
const TOP = 34

const base = computed(() => {
  const pressed = shape.frets.filter((f) => f > 0)
  return Math.max(...pressed, 0) > ROWS ? Math.min(...pressed) : 1
})
const x = (string: number) => LEFT + string * GAP
const y = (fret: number) => TOP + (fret - base.value + 0.5) * GAP

const barre = computed(() => {
  if (!shape.barre) return null
  const from = x(shape.frets.indexOf(shape.barre))
  return { x: from - 8, y: y(shape.barre) - 8, width: x(5) - from + 16 }
})
const strings = computed(() =>
  shape.frets.map((fret, string) => ({
    string,
    fret,
    finger: shape.fingers[string],
    role: (fret >= 0 && toneOf(chord, OPEN_MIDI[string] + fret)?.role) || 'root',
  })),
)
const spoken = computed(() =>
  shape.frets.map((f, i) => `${6 - i}弦${f < 0 ? '不彈' : f === 0 ? '空弦' : `${f}格`}`).join('、'),
)
</script>

<template>
  <svg class="diagram" viewBox="0 0 160 156" :width="size" role="img" :aria-label="`${chordName(chord)} 指法：${spoken}`">
    <rect v-if="base === 1" :x="LEFT - 1" :y="TOP - 4" :width="GAP * 5 + 2" height="4" rx="1" class="nut" />
    <text v-else :x="LEFT - 12" :y="y(base) + 4">{{ base }}</text>

    <line v-for="i in ROWS + 1" :key="`h${i}`" :x1="LEFT" :x2="x(5)" :y1="TOP + (i - 1) * GAP" :y2="TOP + (i - 1) * GAP" class="wire" />
    <line v-for="i in 6" :key="`v${i}`" :x1="x(i - 1)" :x2="x(i - 1)" :y1="TOP" :y2="TOP + ROWS * GAP" class="wire" />

    <rect v-if="barre" v-bind="barre" height="16" rx="8" class="barre" />

    <template v-for="s in strings" :key="s.string">
      <text v-if="s.fret < 0" :x="x(s.string)" :y="TOP - 11" class="top-mark">×</text>
      <circle v-else-if="s.fret === 0" :cx="x(s.string)" :cy="TOP - 15" r="4.5" class="open-ring" :class="s.role" />
      <g v-else class="finger" :class="s.role">
        <circle :cx="x(s.string)" :cy="y(s.fret)" r="9" />
        <text :x="x(s.string)" :y="y(s.fret) + 4">{{ s.finger }}</text>
      </g>
    </template>
  </svg>
</template>
