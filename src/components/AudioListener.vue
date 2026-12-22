<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import ChoiceGroup from './ChoiceGroup.vue'

/** 使用者自己的音檔：只在瀏覽器內播放，可放慢與循環片段 */
const player = useTemplateRef('player')
const file = ref<{ url: string; name: string } | null>(null)
const rate = ref(1)
const from = ref<number | null>(null)
const to = ref<number | null>(null)
const failed = ref(false)

const RATES = [0.5, 0.65, 0.8, 1].map((r) => ({ value: r, text: r === 1 ? '原速' : `${r * 100}%` }))
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`

function release() {
  if (file.value) URL.revokeObjectURL(file.value.url)
}
function clearLoop() {
  from.value = null
  to.value = null
}
function load(e: Event) {
  const picked = (e.target as HTMLInputElement).files?.[0]
  if (!picked) return
  release()
  file.value = { url: URL.createObjectURL(picked), name: picked.name }
  failed.value = false
  clearLoop()
}
function applyRate() {
  if (player.value) player.value.playbackRate = rate.value
}
function markStart() {
  const t = player.value!.currentTime
  from.value = t
  if (to.value !== null && to.value <= t) to.value = null
}
function markEnd() {
  const t = player.value!.currentTime
  if (from.value !== null && t > from.value + 0.2) to.value = t
}

watch(rate, applyRate)
watch([from, to], ([a, b], _, onCleanup) => {
  if (a === null || b === null) return
  // timeupdate 每秒只觸發約 4 次，短片段會超過終點，改用較密的輪詢
  const id = window.setInterval(() => {
    const el = player.value
    if (el && !el.paused && el.currentTime >= b) el.currentTime = a
  }, 30)
  onCleanup(() => window.clearInterval(id))
})
onBeforeUnmount(release)
</script>

<template>
  <div class="listener">
    <label class="file">
      <input type="file" accept="audio/*" @change="load" />
      <span class="button quiet">{{ file ? '換一個音檔' : '載入音檔' }}</span>
      <span>{{ file ? file.name : '選用。檔案只在你的瀏覽器裡播放，不會上傳。' }}</span>
    </label>
    <p v-if="failed" class="error">這個檔案無法播放，請換成 MP3、M4A 或 WAV。</p>
    <template v-if="file">
      <audio ref="player" :src="file.url" controls @error="failed = true" @loadedmetadata="applyRate" />
      <ChoiceGroup v-model="rate" label="放慢" :options="RATES" />
      <div class="chips">
        <button type="button" class="chip" @click="markStart">循環起點 {{ from === null ? '' : clock(from) }}</button>
        <button type="button" class="chip" :disabled="from === null" @click="markEnd">循環終點 {{ to === null ? '' : clock(to) }}</button>
        <button v-if="from !== null" type="button" class="chip" @click="clearLoop">取消循環</button>
      </div>
    </template>
  </div>
</template>
