<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import FretBoard from '../components/FretBoard.vue'
import LessonSection from '../components/LessonSection.vue'
import MelodyGrid from '../components/MelodyGrid.vue'
import RoleLegend from '../components/RoleLegend.vue'
import SongPicker from '../components/SongPicker.vue'
import TempoSlider from '../components/TempoSlider.vue'
import { useLoop } from '../composables/useLoop'
import { useSongs } from '../composables/useSongs'
import { pluck, strum } from '../lib/audio'
import { chordMarks } from '../lib/marks'
import { generateMelody, toPosition, toTab } from '../lib/melody'
import { QUALITIES, chordName, keyName, romanOf, toneOf, voicing } from '../lib/music'
import { STEPS, type Song } from '../lib/songs'

const { song } = useSongs()
const backing = ref(true)
const total = computed(() => song.value.chords.length * STEPS)

const { step, playing, toggle } = useLoop({
  bpm: () => song.value.bpm,
  total: () => total.value,
  stepsPerBeat: 2,
  onStep(i, time, seconds) {
    const { chords, melody } = song.value
    if (backing.value && i % 4 === 0) strum(voicing(chords[Math.floor(i / STEPS)]), time, i % STEPS ? 0.08 : 0.15, seconds * 4)
    const note = melody[i]
    if (note === null) return
    // 讓音延續到下一個音出現，最長一小節
    let hold = 1
    while (i + hold < total.value && melody[i + hold] === null && hold < STEPS) hold++
    pluck(note, time, 0.65, seconds * hold)
  },
})

const currentChord = computed(() => song.value.chords[Math.max(0, Math.floor(step.value / STEPS))] ?? song.value.chords[0])
const position = computed(() => {
  const note = step.value < 0 ? null : (song.value.melody[step.value] ?? null)
  if (note === null) return ''
  const { string, fret } = toPosition(note)
  return `，正在彈第 ${6 - string} 弦${fret === 0 ? '空弦' : `第 ${fret} 格`}`
})

const count = computed(() => song.value.melody.filter((m) => m !== null).length)
const hint = computed(() => {
  const strong = song.value.melody.flatMap((m, i) => (m !== null && i % 4 === 0 ? [{ m, chord: song.value.chords[Math.floor(i / STEPS)] }] : []))
  const landed = strong.filter(({ m, chord }) => toneOf(chord, m)).length
  if (count.value === 0) return '還沒有音。先在每小節第 1 拍各放一個有顏色的音，播放聽聽看，再慢慢補中間。'
  if (strong.length === 0) return '目前重拍上沒有音。試著在第 1 拍放一個和弦音，旋律會比較穩。'
  const advice =
    landed === strong.length
      ? '很穩，可以大膽改中間的經過音。'
      : '不在和弦音上的重拍會有懸著的感覺。喜歡就留著，不喜歡就移到有顏色的格子。'
  return `重拍上有 ${strong.length} 個音，其中 ${landed} 個是和弦音。${advice}`
})

const backup = ref<{ id: string; melody: Song['melody'] } | null>(null)
const canUndo = computed(() => backup.value?.id === song.value.id && backup.value.melody.length === song.value.melody.length)
function replace(melody: Song['melody']) {
  backup.value = { id: song.value.id, melody: song.value.melody }
  song.value.melody = melody
}
function undo() {
  if (backup.value) song.value.melody = backup.value.melody
  backup.value = null
}
function toggleNote(i: number, midi: number) {
  const on = song.value.melody[i] === midi
  if (!on && !playing.value) pluck(midi, 0, 0.6, 0.8)
  // 換成新陣列而不是就地修改，復原用的備份才不會跟著變
  song.value.melody = song.value.melody.map((m, k) => (k === i ? (on ? null : midi) : m))
}

const tab = computed(() => toTab(song.value, (b) => chordName(song.value.chords[b])))
const copied = ref(false)
let copiedTimer: number | undefined
async function copyTab() {
  try {
    await navigator.clipboard.writeText(`${song.value.title}\n${keyName(song.value.key)}  ${song.value.bpm} BPM\n\n${tab.value}`)
    copied.value = true
    window.clearTimeout(copiedTimer)
    copiedTimer = window.setTimeout(() => (copied.value = false), 1800)
  } catch {
    window.alert('瀏覽器不允許複製，請直接選取六線譜文字。')
  }
}
onBeforeUnmount(() => window.clearTimeout(copiedTimer))
</script>

<template>
  <LessonSection v-if="song.chords.length === 0" title="先準備一個和弦進行">
    <SongPicker />
    <p>「{{ song.title || '未命名的歌' }}」還沒有和弦。先去抓一段，或切換到另一首歌。</p>
    <RouterLink class="button" to="/song">去抓和弦進行</RouterLink>
  </LessonSection>

  <template v-else>
    <LessonSection title="旋律的骨架就藏在和弦裡">
      <ol class="steps">
        <li><b>重拍放和弦音。</b>每小節的第 1、3 拍踩在當下和弦的音上，聽起來就會「對」。</li>
        <li><b>中間用鄰近的音連起來。</b>一次走一兩階，像說話一樣，不要一直大跳。</li>
        <li><b>重複節奏，再留白。</b>同樣的節奏換幾個音，就有樂句的感覺。最後一小節讓它停下來。</li>
      </ol>
    </LessonSection>

    <LessonSection title="旋律工作台">
      <SongPicker />
      <p>{{ keyName(song.key) }}，{{ song.chords.map((c) => romanOf(c, song.key)).join('–') }}。有顏色的格子是那一小節的和弦音，暗色格子是經過音。點格子放音，再點一次拿掉。</p>
      <RoleLegend :seventh="song.chords.some((c) => QUALITIES[c.quality].intervals.length > 3)" />
      <MelodyGrid :song="song" :step="step" @toggle="toggleNote" />
      <TempoSlider v-model="song.bpm" />
      <div class="row">
        <label class="check"><input v-model="backing" type="checkbox" />播放和弦伴奏</label>
        <div class="actions">
          <button v-if="canUndo" type="button" class="button quiet" @click="undo">復原</button>
          <button type="button" class="button quiet" :disabled="count === 0" @click="replace(song.melody.map(() => null))">清空</button>
          <button type="button" class="button quiet" @click="replace(generateMelody(song))">幫我起個頭</button>
          <button type="button" class="button" @click="toggle">{{ playing ? '停止' : '播放' }}</button>
        </div>
      </div>
      <p class="note">{{ hint }}</p>
    </LessonSection>

    <LessonSection title="在吉他上彈出來">
      <p>{{ playing ? '現在這小節是' : '第一小節是' }} <strong>{{ chordName(currentChord) }}</strong>，指板上是它的和弦音。播放時會跟著和弦換位置{{ position }}。</p>
      <FretBoard :marks="chordMarks(currentChord)" />
      <pre class="tab" tabindex="0" aria-label="六線譜">{{ tab }}</pre>
      <button type="button" class="button quiet" @click="copyTab">{{ copied ? '已複製' : '複製六線譜' }}</button>
    </LessonSection>
  </template>
</template>
