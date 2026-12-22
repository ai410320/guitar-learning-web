<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ChoiceGroup from '../components/ChoiceGroup.vue'
import ChordDiagram from '../components/ChordDiagram.vue'
import LessonSection from '../components/LessonSection.vue'
import TempoSlider from '../components/TempoSlider.vue'
import { useLoop } from '../composables/useLoop'
import { click, strum } from '../lib/audio'
import { chordName, shapesFor, voicing } from '../lib/music'
import { parseChords } from '../lib/songs'

const SETS = [
  { value: 'Em Am', text: 'Em ↔ Am' },
  { value: 'G C', text: 'G ↔ C' },
  { value: 'D A G', text: 'D A G' },
  { value: 'G D Em C', text: 'G D Em C' },
  { value: 'C Am F G', text: 'C Am F G' },
]
const set = ref(SETS[0].value)
const bpm = ref(60)
const demo = ref(true)
const chords = computed(() => parseChords(set.value))

const { step, playing, stop, toggle } = useLoop({
  bpm: () => bpm.value,
  total: () => chords.value.length * 4,
  stepsPerBeat: 1,
  onStep(i, time) {
    click(time, i % 4 === 0)
    if (demo.value && i % 4 !== 3) strum(voicing(chords.value[Math.floor(i / 4)]), time, i % 4 ? 0.16 : 0.26, 0.9)
  },
})
watch(set, stop)

const current = computed(() => (step.value < 0 ? 0 : Math.floor(step.value / 4)))
const upcoming = computed(() => (current.value + 1) % chords.value.length)
const beat = computed(() => (step.value < 0 ? -1 : step.value % 4))
</script>

<template>
  <LessonSection title="慢慢換，但不要停">
    <p>每個和弦四拍：前三拍刷弦，第四拍放開手去準備下一個。速度調到你<b>完全不會卡住</b>為止，穩了再加 5 BPM。</p>
    <ChoiceGroup v-model="set" label="和弦組合" :options="SETS" />
    <TempoSlider v-model="bpm" :max="140" />
    <div class="switcher">
      <figure
        v-for="(chord, i) in chords"
        :key="chordName(chord)"
        :data-now="(playing && i === current) || undefined"
        :data-next="(playing && i === upcoming) || undefined"
      >
        <figcaption>{{ chordName(chord) }}</figcaption>
        <ChordDiagram :chord="chord" :shape="shapesFor(chord)[0]" :size="140" />
      </figure>
    </div>
    <div class="beats" aria-hidden="true">
      <span v-for="b in 4" :key="b" :data-on="beat === b - 1 || undefined">{{ b === 4 ? '換' : b }}</span>
    </div>
    <div class="row">
      <label class="check"><input v-model="demo" type="checkbox" />播放示範和弦（關掉就只剩節拍器）</label>
      <button type="button" class="button" @click="toggle">{{ playing ? '停止' : '開始練習' }}</button>
    </div>
  </LessonSection>

  <LessonSection title="找出不用動的手指">
    <p>換和弦最快的方法是少動。C 換到 Am 時，食指和中指都留在原位，只有無名指從第 5 弦移到第 3 弦。G 換到 Em 時，Em 可以改用食指和中指按，食指就能留在第 5 弦第 2 格。先看圖找出共同的手指，再開始練。</p>
  </LessonSection>
</template>
