<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ChoiceGroup from '../components/ChoiceGroup.vue'
import ChordDiagram from '../components/ChordDiagram.vue'
import FretBoard from '../components/FretBoard.vue'
import LessonSection from '../components/LessonSection.vue'
import RoleLegend from '../components/RoleLegend.vue'
import { strum } from '../lib/audio'
import { shapeMarks } from '../lib/marks'
import { A_SHAPES, E_SHAPES, OPEN_MIDI, QUALITIES, SHARP_NAMES, chordName, mod, moveShape, pretty, shapeMidis, type Chord, type Quality } from '../lib/music'

type Form = 'E' | 'A'
const FORMS: { value: Form; text: string }[] = [
  { value: 'E', text: 'E 型（根音在第 6 弦）' },
  { value: 'A', text: 'A 型（根音在第 5 弦）' },
]
const QUALITY_OPTIONS = (['maj', 'min', '7', 'm7'] as Quality[]).map((q) => ({ value: q, text: QUALITIES[q].label }))

const form = ref<Form>('E')
const quality = ref<Quality>('maj')
const fret = ref(1)

const rootString = computed(() => (form.value === 'E' ? 0 : 1))
const place = computed(() => (fret.value === 0 ? '空弦' : `第 ${fret.value} 格`))
const shape = computed(() => moveShape((form.value === 'E' ? E_SHAPES : A_SHAPES)[quality.value]!, fret.value, ''))
const chord = computed<Chord>(() => ({
  root: SHARP_NAMES[mod(OPEN_MIDI[rootString.value] + fret.value, 12)],
  quality: quality.value,
}))
const play = () => strum(shapeMidis(shape.value))
watch(fret, play)
</script>

<template>
  <LessonSection title="一個手型，按出十二個和弦">
    <p>開放和弦裡的空弦，可以想成琴枕幫你按著。把食指橫壓下去代替琴枕，整個手型就能在琴頸上滑動。<b>食指壓到哪個根音，就是哪個和弦。</b></p>
    <ChoiceGroup v-model="form" label="手型" :options="FORMS" />
    <ChoiceGroup v-model="quality" label="種類" :options="QUALITY_OPTIONS" />
    <label class="tempo">
      <span>食指位置</span>
      <input v-model.number="fret" type="range" min="0" max="9" />
      <output>{{ place }}</output>
    </label>
    <div class="chord-focus">
      <ChordDiagram :chord="chord" :shape="shape" :size="230" />
      <div>
        <h3>{{ chordName(chord) }}</h3>
        <p>第 {{ 6 - rootString }} 弦{{ place }}是 {{ pretty(chord.root) }}，所以這是 {{ chordName(chord) }}。{{ fret === 0 ? '沒有食指橫壓時，它就是你學過的開放和弦。' : '' }}</p>
        <button type="button" class="button" @click="play">刷一下</button>
      </div>
    </div>
    <FretBoard :marks="shapeMarks(chord, shape)" />
    <RoleLegend :seventh="QUALITIES[quality].intervals.length > 3" />
  </LessonSection>

  <LessonSection title="讓封閉和弦比較好按">
    <ol class="steps">
      <li>食指用側面壓，不是用柔軟的指腹。</li>
      <li>先從第 5 格開始練，那裡的弦比第 1 格好壓。</li>
      <li>靠手臂的重量往後帶，不要只靠拇指夾。</li>
      <li>F 還按不穩時，先用 Fmaj7 代替，歌照樣彈得下去。</li>
    </ol>
  </LessonSection>
</template>
