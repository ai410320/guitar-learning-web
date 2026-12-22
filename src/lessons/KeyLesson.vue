<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import KeyPicker from '../components/KeyPicker.vue'
import LessonSection from '../components/LessonSection.vue'
import { useLoop } from '../composables/useLoop'
import { strum } from '../lib/audio'
import { chordName, diatonic, sameChord, voicing, type Key } from '../lib/music'
import { PRESETS } from '../lib/songs'

const key = ref<Key>({ tonic: 'G', mode: 'major' })
const preset = ref(PRESETS[0])
const table = computed(() => diatonic(key.value))
const usable = computed(() => PRESETS.filter((p) => p.key.mode === key.value.mode))

/** 把範例進行換算成級數，再套到目前的調 */
const degrees = computed(() => {
  const source = diatonic(preset.value.key)
  return preset.value.chords.map((c) => source.findIndex((d) => sameChord(d.chord, c)))
})
const progression = computed(() => degrees.value.map((d) => table.value[d]))

const { step, playing, stop, toggle } = useLoop({
  bpm: () => 92,
  total: () => progression.value.length * 4,
  stepsPerBeat: 1,
  loop: false,
  onStep: (i, time) => strum(voicing(progression.value[Math.floor(i / 4)].chord), time, i % 4 ? 0.14 : 0.28, 0.8),
})
const bar = computed(() => (step.value < 0 ? -1 : Math.floor(step.value / 4)))

watch(key, (k) => {
  stop()
  if (preset.value.key.mode !== k.mode) preset.value = usable.value[0]
})
watch(preset, stop)
</script>

<template>
  <LessonSection title="一首歌通常只用七個和弦">
    <p>在調的音階上，每個音都往上疊一個三和弦，就得到這個調的七個「家族和弦」。抓歌時先找出調，要猜的和弦就從幾十個變成七個，而且最常出現的只有四到六個。</p>
    <KeyPicker v-model="key" />
    <div class="degrees">
      <button
        v-for="(d, i) in table"
        :key="i"
        type="button"
        class="degree"
        :data-func="d.func"
        :data-now="degrees[bar] === i || undefined"
        @click="strum(voicing(d.chord))"
      >
        <span class="roman">{{ d.roman }}</span>
        <strong>{{ chordName(d.chord) }}</strong>
        <small>{{ d.func }}</small>
      </button>
    </div>
    <dl class="funcs">
      <div data-func="家"><dt>家</dt><dd>穩定，可以停下來。</dd></div>
      <div data-func="出走"><dt>出走</dt><dd>離開家，故事往前。</dd></div>
      <div data-func="緊張"><dt>緊張</dt><dd>想回家，常接主和弦。</dd></div>
    </dl>
    <p v-if="key.mode === 'minor'" class="note">小調的 v 常被換成大三和弦 V（或 V7），回家的力道更強。聽到不在表上的大三和弦時，先想到它。</p>
  </LessonSection>

  <LessonSection title="級數讓你只記一次">
    <p>羅馬數字記的是「第幾個和弦」。換了調，和弦名字全變，但級數和感覺不變。選一個進行來聽，再回上面換調試試。</p>
    <div class="chips">
      <button v-for="p in usable" :key="p.name" type="button" class="chip" :aria-pressed="p.name === preset.name" @click="preset = p">{{ p.name }}</button>
    </div>
    <div class="row">
      <p class="progression">
        <span v-for="(d, i) in progression" :key="i" :data-now="bar === i || undefined">
          <b>{{ chordName(d.chord) }}</b>
          <small>{{ d.roman }}</small>
        </span>
      </p>
      <button type="button" class="button" @click="toggle">{{ playing ? '停止' : '播放' }}</button>
    </div>
  </LessonSection>
</template>
