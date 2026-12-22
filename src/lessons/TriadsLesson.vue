<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ChoiceGroup from '../components/ChoiceGroup.vue'
import FretBoard from '../components/FretBoard.vue'
import LessonSection from '../components/LessonSection.vue'
import RoleLegend from '../components/RoleLegend.vue'
import { arpeggio, pluck, strum } from '../lib/audio'
import { chordMarks } from '../lib/marks'
import { NATURALS, QUALITIES, QUALITY_LIST, ROOTS, SHARP_NAMES, chordName, chordTones, mod, pcOf, pretty, voicing, type Chord, type Quality } from '../lib/music'
import { pick, pickOther } from '../lib/random'

const FEELING: Record<Quality, string> = {
  maj: '明亮、穩定。',
  min: '三音低了半音，聽起來比較暗、比較內斂。',
  dim: '三音和五音都低半音，緊繃，很想往下一個和弦走。',
  '7': '大三和弦加上小七度，帶著推力，常用來回到主和弦。',
  maj7: '大三和弦加上大七度，柔和、慵懶。',
  m7: '小三和弦加上小七度，比小三和弦圓潤。',
}
const ROOT_OPTIONS = ROOTS.map((r) => ({ value: r, text: pretty(r) }))
const QUALITY_OPTIONS = QUALITY_LIST.map((q) => ({ value: q, text: QUALITIES[q].label }))

const root = ref('C')
const quality = ref<Quality>('maj')
const chord = computed<Chord>(() => ({ root: root.value, quality: quality.value }))
const tones = computed(() => chordTones(chord.value))
const ladder = computed(() =>
  Array.from({ length: 12 }, (_, semitones) => ({ semitones, tone: tones.value.find((t) => t.semitones === semitones) })),
)
watch(quality, () => strum(voicing(chord.value)))

const quiz = ref<Chord>({ root: 'G', quality: 'maj' })
const quizTones = computed(() => chordTones(quiz.value))
const found = ref<number[]>([])
const miss = ref<string | null>(null)
const done = computed(() => found.value.length === quizTones.value.length)
const foundMarks = computed(() =>
  chordMarks(quiz.value).filter((m) => found.value.includes(quizTones.value.findIndex((t) => t.role === m.role))),
)
let reward: number | undefined

function answer(_string: number, _fret: number, midi: number) {
  const i = quizTones.value.findIndex((t) => t.pc === mod(midi, 12))
  miss.value = i < 0 ? pretty(SHARP_NAMES[mod(midi, 12)]) : null
  if (i < 0 || found.value.includes(i)) return
  found.value.push(i)
  if (done.value) reward = window.setTimeout(() => strum(voicing(quiz.value)), 450)
}
function next() {
  quiz.value = { root: pickOther(NATURALS, quiz.value.root), quality: pick<Quality>(['maj', 'min']) }
  found.value = []
  miss.value = null
}
onBeforeUnmount(() => window.clearTimeout(reward))

const feedback = computed(() => {
  if (done.value) return `完成！${chordName(quiz.value)} = ${quizTones.value.map((t) => pretty(t.name)).join('、')}`
  if (miss.value) return `${miss.value} 不在裡面。根音是 ${pretty(quiz.value.root)}，三音要往上數 ${quizTones.value[1].semitones} 格。`
  return `已找到 ${found.value.length} / 3`
})
</script>

<template>
  <LessonSection title="和弦是從根音往上疊出來的">
    <p>選一個音當<b>根音</b>，往上數 4 個半音是<b>大三度</b>，數 7 個半音是<b>五度</b>，三個音一起響就是大三和弦。把三音降低半音，就變成小三和弦。</p>
    <ChoiceGroup v-model="root" label="根音" :options="ROOT_OPTIONS" />
    <ChoiceGroup v-model="quality" label="種類" :options="QUALITY_OPTIONS" />

    <div class="formula">
      <div class="formula-name">
        <strong>{{ chordName(chord) }}</strong>
        <span>{{ QUALITIES[quality].label }}</span>
      </div>
      <div class="ladder" aria-label="根音往上的半音階梯">
        <button
          v-for="{ semitones, tone } in ladder"
          :key="semitones"
          type="button"
          class="rung"
          :class="tone?.role"
          :disabled="!tone"
          :aria-label="tone ? `${pretty(tone.name)}，根音上方 ${semitones} 個半音` : `${semitones} 個半音`"
          @click="pluck(48 + pcOf(root) + semitones)"
        >
          <b v-if="tone">{{ pretty(tone.name) }}</b>
          <small>{{ semitones }}</small>
        </button>
      </div>
    </div>
    <div class="row">
      <p>{{ FEELING[quality] }}</p>
      <div class="actions">
        <button type="button" class="button quiet" @click="arpeggio(voicing(chord))">逐音聽</button>
        <button type="button" class="button" @click="strum(voicing(chord))">一起刷</button>
      </div>
    </div>
    <FretBoard :marks="chordMarks(chord)" />
    <RoleLegend :seventh="tones.length > 3" />
    <p class="note">整支指板上到處都有這幾個音。所謂「按法」，就是挑出手指按得到的一組。這是下一階段的內容。</p>
  </LessonSection>

  <LessonSection title="練習：自己把和弦拼出來">
    <p class="prompt">在指板上點出 <strong>{{ chordName(quiz) }}</strong> 的三個音</p>
    <FretBoard :marks="foundMarks" @pick="answer" />
    <div class="row" aria-live="polite">
      <p>{{ feedback }}</p>
      <button v-if="done" type="button" class="button" @click="next">下一題</button>
    </div>
  </LessonSection>
</template>
