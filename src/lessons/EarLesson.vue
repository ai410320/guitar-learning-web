<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ChoiceGroup from '../components/ChoiceGroup.vue'
import LessonSection from '../components/LessonSection.vue'
import { useLoop } from '../composables/useLoop'
import { pluck, strum } from '../lib/audio'
import { chordName, diatonic, keyName, mod, pcOf, voicing, type Chord, type Key } from '../lib/music'
import { pick, pickOther } from '../lib/random'

const LEVELS = [
  { value: 0, text: '初級：I IV V', degrees: [0, 3, 4] },
  { value: 1, text: '中級：加 vi', degrees: [0, 3, 4, 5] },
  { value: 2, text: '進階：加 ii iii', degrees: [0, 1, 2, 3, 4, 5] },
]
const BARS = 4
const bassOf = (c: Chord) => 40 + mod(pcOf(c.root) - 4, 12)

function makeQuestion(level: number): { key: Key; answer: number[] } {
  const answer = [0]
  while (answer.length < BARS) answer.push(pickOther(LEVELS[level].degrees, answer[answer.length - 1]))
  return { key: { tonic: pick(['C', 'G', 'D']), mode: 'major' }, answer }
}

const level = ref(0)
const question = ref(makeQuestion(0))
const guess = ref<number[]>([0])
const checked = ref(false)
const bassOnly = ref(false)
const table = computed(() => diatonic(question.value.key))
const right = computed(() => question.value.answer.filter((d, i) => guess.value[i] === d).length)

const { step, playing, stop, toggle } = useLoop({
  bpm: () => 80,
  total: () => BARS * 4,
  stepsPerBeat: 1,
  loop: false,
  onStep(i, time) {
    const { chord } = table.value[question.value.answer[Math.floor(i / 4)]]
    if (bassOnly.value) {
      if (i % 2 === 0) pluck(bassOf(chord), time, 0.6, 1.3)
    } else if (i % 4 !== 3) strum(voicing(chord), time, i % 4 ? 0.14 : 0.28, 0.9)
  },
})
const bar = computed(() => (step.value < 0 ? -1 : Math.floor(step.value / 4)))

const slots = computed(() =>
  question.value.answer.map((d, i) => {
    const g = guess.value[i]
    const answer = table.value[d]
    const chosen = g === undefined ? undefined : table.value[g]
    const wrong = checked.value && g !== d
    return {
      name: chosen ? chordName(chosen.chord) : '？',
      hint: wrong ? `答案 ${chordName(answer.chord)}（${answer.roman}）` : (chosen?.roman ?? `第 ${i + 1} 小節`),
      state: checked.value ? (wrong ? 'wrong' : 'right') : undefined,
    }
  }),
)
const feedback = computed(() => {
  if (!checked.value) return '填滿四格後對答案。'
  return right.value === BARS ? '全對！' : `四個對了 ${right.value} 個。再播一次，盯著錯的那格聽低音。`
})

function choose(degree: number) {
  if (!playing.value) strum(voicing(table.value[degree].chord))
  guess.value.push(degree)
}
function next() {
  stop()
  question.value = makeQuestion(level.value)
  guess.value = [0]
  checked.value = false
}
watch(level, next)
</script>

<template>
  <LessonSection title="抓和弦的順序：低音、明暗、感覺">
    <ol class="steps">
      <li><b>聽低音。</b>每次和弦換的時候，低音通常就是根音。跟著哼出來，再到第 5、6 弦上找。</li>
      <li><b>聽明暗。</b>同一個根音，大三和弦亮、小三和弦暗。知道調之後，這一步幾乎可以直接推出來。</li>
      <li><b>聽感覺。</b>像回到家是 I，想回家是 V，走出門是 IV，帶點感傷的家是 vi。</li>
    </ol>
  </LessonSection>

  <LessonSection title="聽力練習：四小節是哪些和弦？">
    <ChoiceGroup v-model="level" label="難度" :options="LEVELS" />
    <p>這題是 <strong>{{ keyName(question.key) }}</strong>，第一個和弦固定是主和弦 {{ chordName(table[0].chord) }}。</p>
    <div class="row start">
      <button type="button" class="button" @click="toggle">{{ playing ? '停止' : '播放題目' }}</button>
      <label class="check"><input v-model="bassOnly" type="checkbox" />只聽低音</label>
    </div>
    <div class="slots">
      <div v-for="(slot, i) in slots" :key="i" class="slot" :data-now="bar === i || undefined" :data-state="slot.state">
        <strong>{{ slot.name }}</strong>
        <small>{{ slot.hint }}</small>
      </div>
    </div>
    <div v-if="!checked" class="chips" role="group" aria-label="選擇和弦">
      <button v-for="d in LEVELS[level].degrees" :key="d" type="button" class="chip big" :disabled="guess.length >= BARS" @click="choose(d)">
        {{ chordName(table[d].chord) }} <small>{{ table[d].roman }}</small>
      </button>
      <button type="button" class="chip" :disabled="guess.length < 2" @click="guess.pop()">退一格</button>
    </div>
    <div class="row" aria-live="polite">
      <p>{{ feedback }}</p>
      <button v-if="checked" type="button" class="button" @click="next">下一題</button>
      <button v-else type="button" class="button" :disabled="guess.length < BARS" @click="checked = true">對答案</button>
    </div>
  </LessonSection>
</template>
