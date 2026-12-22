<script setup lang="ts">
import { computed, ref } from 'vue'
import AudioListener from '../components/AudioListener.vue'
import ChordDiagram from '../components/ChordDiagram.vue'
import FretBoard from '../components/FretBoard.vue'
import LessonSection from '../components/LessonSection.vue'
import SongPicker from '../components/SongPicker.vue'
import TempoSlider from '../components/TempoSlider.vue'
import { useLoop } from '../composables/useLoop'
import { useSongs } from '../composables/useSongs'
import { click, strum } from '../lib/audio'
import { FRETS, type Mark } from '../lib/marks'
import { OPEN_MIDI, QUALITIES, QUALITY_LIST, ROOTS, chordName, diatonic, guessKeys, keyName, mod, pcOf, pretty, romanOf, sameChord, shapesFor, voicing, type Chord, type Key } from '../lib/music'
import { PRESETS, addBar, newSong, removeBar } from '../lib/songs'

const { song, add, update } = useSongs()

const { step, playing, toggle } = useLoop({
  bpm: () => song.value.bpm,
  total: () => song.value.chords.length * 4,
  stepsPerBeat: 1,
  onStep(i, time) {
    const chord = song.value.chords[Math.floor(i / 4)]
    click(time, i % 4 === 0)
    strum(voicing(chord), time, i % 4 ? 0.13 : 0.26, 0.9)
  },
})
const bar = computed(() => (step.value < 0 ? -1 : Math.floor(step.value / 4)))

/** 這個調的和弦；小調多給一個常用的大三和弦 V */
const palette = computed<Chord[]>(() => {
  const chords = diatonic(song.value.key).map((d) => d.chord)
  return song.value.key.mode === 'minor' ? [...chords, { root: chords[4].root, quality: 'maj' }] : chords
})
const bassMarks = computed<Mark[]>(() =>
  [0, 1].flatMap((string) =>
    Array.from({ length: FRETS + 1 }, (_, fret) => {
      const hit = palette.value.find((p) => pcOf(p.root) === mod(OPEN_MIDI[string] + fret, 12))
      return hit ? [{ string, fret, label: pretty(hit.root) }] : []
    }).flat(),
  ),
)
const unique = computed(() => song.value.chords.filter((c, i, all) => all.findIndex((d) => sameChord(d, c)) === i))
const guesses = computed(() => guessKeys(song.value.chords).slice(0, 3))
const isCurrentKey = (k: Key) => k.tonic === song.value.key.tonic && k.mode === song.value.key.mode

const free = ref<Chord>({ root: 'E', quality: '7' })
function append(chord: Chord) {
  if (!playing.value) strum(voicing(chord))
  update((s) => addBar(s, { ...chord }))
}

let taps: number[] = []
function tap() {
  const now = performance.now()
  if (taps.length && now - taps[taps.length - 1] > 2000) taps = []
  taps = [...taps, now].slice(-8)
  if (taps.length < 3) return
  const bpm = Math.round(60000 / ((now - taps[0]) / (taps.length - 1)))
  song.value.bpm = Math.min(180, Math.max(40, bpm))
}
</script>

<template>
  <LessonSection title="選一首歌來抓">
    <p>挑和弦少、伴奏乾淨的歌，先只抓一段副歌。你記下的內容會自動存在這台電腦的瀏覽器裡，下一課可以直接拿來做旋律。</p>
    <SongPicker />
    <div class="fields">
      <label>
        <span>歌名</span>
        <input v-model="song.title" type="text" />
      </label>
      <div class="tempo-tap">
        <TempoSlider v-model="song.bpm" />
        <button type="button" class="button quiet" @click="tap">跟著拍子點</button>
      </div>
    </div>
    <AudioListener />
  </LessonSection>

  <LessonSection title="1. 找每小節的低音">
    <p>放慢、循環一小節，哼出最低的那個音，再到這兩條弦上找。找到的音就是和弦的根音。</p>
    <FretBoard :strings="[1, 0]" :marks="bassMarks" />
    <p class="note">標出來的是 {{ keyName(song.key) }} 的音。還不知道調也沒關係，先照聽到的填，第 3 步會幫你推。</p>
  </LessonSection>

  <LessonSection title="2. 把和弦一小節一小節填進去">
    <div class="chips" role="group" :aria-label="`${keyName(song.key)} 的和弦`">
      <button v-for="p in palette" :key="chordName(p)" type="button" class="chip big" @click="append(p)">
        {{ chordName(p) }} <small>{{ romanOf(p, song.key) }}</small>
      </button>
    </div>
    <div class="free-chord">
      <span>其他和弦</span>
      <select v-model="free.root" aria-label="根音">
        <option v-for="r in ROOTS" :key="r" :value="r">{{ pretty(r) }}</option>
      </select>
      <select v-model="free.quality" aria-label="種類">
        <option v-for="q in QUALITY_LIST" :key="q" :value="q">{{ QUALITIES[q].label }}</option>
      </select>
      <button type="button" class="button quiet" @click="append(free)">加入 {{ chordName(free) }}</button>
    </div>

    <div v-if="song.chords.length === 0" class="empty">
      <p>還沒有和弦。點上面的和弦加入第一小節，或從常見進行開始：</p>
      <div class="chips">
        <button v-for="p in PRESETS" :key="p.name" type="button" class="chip" @click="add(newSong(p))">{{ p.name }}</button>
      </div>
    </div>
    <template v-else>
      <ol class="bars">
        <li v-for="(chord, i) in song.chords" :key="i" :data-now="bar === i || undefined">
          <button type="button" class="bar-chord" :aria-label="`第 ${i + 1} 小節 ${chordName(chord)}，點一下試聽`" @click="strum(voicing(chord))">
            <strong>{{ chordName(chord) }}</strong>
            <small>{{ romanOf(chord, song.key) }}</small>
          </button>
          <button type="button" class="bar-remove" :aria-label="`刪除第 ${i + 1} 小節`" @click="update((s) => removeBar(s, i))">×</button>
        </li>
      </ol>
      <div class="row">
        <p>和原曲對照著聽，不對就刪掉重填。</p>
        <button type="button" class="button" @click="toggle">{{ playing ? '停止' : '播放這個進行' }}</button>
      </div>
    </template>
  </LessonSection>

  <LessonSection title="3. 用和弦反推調性">
    <p v-if="guesses.length === 0">填入兩三個和弦後，這裡會列出最可能的調。</p>
    <template v-else>
      <p>最可能的調排在最前面。開頭和結尾的和弦常常就是主和弦，所以會優先考慮。</p>
      <ul class="guesses">
        <li v-for="g in guesses" :key="keyName(g.key)" :data-on="isCurrentKey(g.key) || undefined">
          <strong>{{ keyName(g.key) }}</strong>
          <span>{{ unique.length }} 種和弦有 {{ g.inKey }} 種在調內{{ g.outside.length ? `，${g.outside.map(chordName).join('、')} 在調外` : '' }}</span>
          <button type="button" class="button quiet" :disabled="isCurrentKey(g.key)" @click="song.key = g.key">{{ isCurrentKey(g.key) ? '使用中' : '設成這個調' }}</button>
        </li>
      </ul>
      <p class="note">只有一個和弦在調外時，先回去確認有沒有聽錯大小；再聽還是那個和弦，那就是作曲者刻意借來的色彩。</p>
    </template>
  </LessonSection>

  <LessonSection v-if="unique.length" title="4. 這首歌要用到的按法">
    <div class="switcher">
      <figure v-for="chord in unique" :key="chordName(chord)">
        <figcaption>{{ chordName(chord) }}</figcaption>
        <ChordDiagram :chord="chord" :shape="shapesFor(chord)[0]" :size="140" />
      </figure>
    </div>
    <RouterLink class="button" to="/melody">拿這個進行去做旋律</RouterLink>
  </LessonSection>
</template>
