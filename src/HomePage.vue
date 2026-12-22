<script setup lang="ts">
import { computed, ref } from 'vue'
import ChordDiagram from './components/ChordDiagram.vue'
import FretBoard from './components/FretBoard.vue'
import { useLoop } from './composables/useLoop'
import { useProgress } from './composables/useProgress'
import { LESSONS, STAGES } from './lessons'
import { strum } from './lib/audio'
import { shapeMarks } from './lib/marks'
import { chordName, shapesFor, voicing } from './lib/music'
import { parseChords } from './lib/songs'

const DEMO = parseChords('G D Em C')
const done = useProgress()
const picked = ref(0)

const { step, playing, stop, toggle } = useLoop({
  bpm: () => 92,
  total: () => DEMO.length * 4,
  stepsPerBeat: 1,
  loop: false,
  onStep: (i, time) => strum(voicing(DEMO[Math.floor(i / 4)]), time, i % 4 ? 0.14 : 0.28, 0.8),
})
const active = computed(() => (step.value < 0 ? picked.value : Math.floor(step.value / 4)))
const marks = computed(() => shapeMarks(DEMO[active.value], shapesFor(DEMO[active.value])[0]))

function choose(i: number) {
  stop()
  picked.value = i
  strum(voicing(DEMO[i]))
}

const next = computed(() => LESSONS.find((l) => !done.value.includes(l.id)))
const nextLabel = computed(() => {
  if (done.value.length === 0) return '從第一課開始'
  return next.value ? `繼續：${next.value.title}` : '再抓一首歌'
})
</script>

<template>
  <section class="hero">
    <h1>從第一個和弦，<br />彈到自己的旋律</h1>
    <p>先懂和弦的邏輯，再練按法；接著學會抓歌的和弦進行，最後在上面寫一段旋律。</p>
    <div class="actions">
      <RouterLink class="button" :to="`/${next?.id ?? 'song'}`">{{ nextLabel }}</RouterLink>
      <button type="button" class="button quiet" @click="toggle">{{ playing ? '停止' : '聽這四個和弦' }}</button>
    </div>
  </section>

  <section class="stage-demo" aria-label="試彈四個和弦">
    <div class="demo-chords">
      <button v-for="(chord, i) in DEMO" :key="i" type="button" :aria-pressed="i === active" @click="choose(i)">
        <strong>{{ chordName(chord) }}</strong>
        <ChordDiagram :chord="chord" :shape="shapesFor(chord)[0]" :size="120" />
      </button>
    </div>
    <FretBoard :marks="marks" />
  </section>

  <ol class="path">
    <li v-for="stage in STAGES" :key="stage.title">
      <h2>{{ stage.title }}</h2>
      <p>{{ stage.summary }}</p>
      <ul>
        <li v-for="l in stage.lessons" :key="l.id">
          <RouterLink :to="`/${l.id}`">
            <span>{{ l.title }}</span>
            <small>{{ done.includes(l.id) ? '已完成' : l.goal }}</small>
          </RouterLink>
        </li>
      </ul>
    </li>
  </ol>
</template>
