<script setup lang="ts">
import { computed, ref } from 'vue'
import ChordDiagram from '../components/ChordDiagram.vue'
import FretBoard from '../components/FretBoard.vue'
import LessonSection from '../components/LessonSection.vue'
import RoleLegend from '../components/RoleLegend.vue'
import { arpeggio, strum } from '../lib/audio'
import { shapeMarks } from '../lib/marks'
import { OPEN_SHAPES, QUALITIES, chordName, sameChord, shapeMidis, shapesFor, voicing, type Chord } from '../lib/music'

const FINGERS = ['', '食指', '中指', '無名指', '小指']
const TIPS: Record<string, string> = {
  C: '無名指要立起來，別碰到第 4 弦。第 1 弦悶住時，多半是食指太平。',
  A: '三根手指擠在同一格很正常，讓食指稍微靠後，無名指靠近琴衍。',
  G: '先放中指和食指，最後才放小指或無名指，換和弦會比較順。',
  E: '最適合第一個學的和弦，六條弦都能彈。',
  D: '只刷第 4 到第 1 弦。三根手指會排成一個小三角形。',
  Am: '和 E 的手型一模一樣，整組往下移一條弦就好。',
  Em: '只要兩根手指。和 E 相比，差別只有第 3 弦的食指。',
  Dm: '食指按第 1 弦第 1 格，和 D 比就是三音低了半音。',
}
const all: Chord[] = OPEN_SHAPES.map(({ root, quality }) => ({ root, quality }))
const groups = [
  { name: '先學這八個', chords: all.slice(0, 8) },
  { name: '加上七音', chords: all.slice(8) },
]

const chord = ref<Chord>({ root: 'E', quality: 'min' })
const shape = computed(() => shapesFor(chord.value)[0])
const tip = computed(() => TIPS[chordName(chord.value)])
const instructions = computed(() =>
  shape.value.frets.flatMap((f, i) => (f > 0 ? [`${FINGERS[shape.value.fingers[i]]}按第 ${6 - i} 弦第 ${f} 格`] : [])),
)
const muted = computed(() => shape.value.frets.flatMap((f, i) => (f < 0 ? [`第 ${6 - i} 弦`] : [])))

function choose(c: Chord) {
  chord.value = c
  strum(voicing(c))
}
</script>

<template>
  <LessonSection title="看懂和弦圖">
    <p>直線是弦，最左邊是最粗的第 6 弦；橫線是琴衍。圓點裡的數字是手指：1 食指、2 中指、3 無名指、4 小指。上方的圓圈代表空弦要彈，× 代表不彈。</p>
    <div v-for="g in groups" :key="g.name" class="choice" role="group" :aria-label="g.name">
      <span class="choice-label">{{ g.name }}</span>
      <div class="chips">
        <button v-for="c in g.chords" :key="chordName(c)" type="button" class="chip" :aria-pressed="sameChord(c, chord)" @click="choose(c)">{{ chordName(c) }}</button>
      </div>
    </div>

    <div class="chord-focus">
      <ChordDiagram :chord="chord" :shape="shape" :size="230" />
      <div>
        <h3>{{ chordName(chord) }}</h3>
        <ol class="steps">
          <li v-for="line in instructions" :key="line">{{ line }}</li>
        </ol>
        <p v-if="muted.length">{{ muted.join('、') }}不要彈。</p>
        <p v-if="tip" class="note">{{ tip }}</p>
        <div class="actions">
          <button type="button" class="button quiet" @click="arpeggio(shapeMidis(shape))">逐弦聽</button>
          <button type="button" class="button" @click="strum(shapeMidis(shape))">刷一下</button>
        </div>
      </div>
    </div>
    <FretBoard :marks="shapeMarks(chord, shape)" />
    <RoleLegend :seventh="QUALITIES[chord.quality].intervals.length > 3" />
  </LessonSection>

  <LessonSection title="按不響的時候，依序檢查">
    <ol class="steps">
      <li>指尖貼近靠琴身那側的琴衍，不要按在格子正中間。越靠近越省力。</li>
      <li>用指尖按，第一指節彎起來，才不會碰到隔壁的弦。</li>
      <li>拇指放在琴頸背面，大約對著中指。</li>
      <li>用右手一條一條撥，找出悶住的那條，只調整那根手指。</li>
    </ol>
  </LessonSection>
</template>
