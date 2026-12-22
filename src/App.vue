<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProgress } from './composables/useProgress'
import { LESSONS, STAGES } from './lessons'

const route = useRoute()
const router = useRouter()
const done = useProgress()
const menuOpen = ref(false)
const main = useTemplateRef('main')

const index = computed(() => LESSONS.findIndex((l) => l.id === route.name))
const lesson = computed(() => LESSONS[index.value])
const next = computed(() => (lesson.value ? LESSONS[index.value + 1] : undefined))
const doneCount = computed(() => LESSONS.filter((l) => done.value.includes(l.id)).length)

router.afterEach(async (_to, from) => {
  menuOpen.value = false
  // 換頁後把焦點移到內容，鍵盤與螢幕報讀使用者才不會停在側邊欄；首次載入不搶焦點
  if (!from.name) return
  await nextTick()
  main.value?.focus({ preventScroll: true })
})
</script>

<template>
  <div class="app">
    <header class="side" :data-open="menuOpen || undefined">
      <div class="side-top">
        <RouterLink class="brand" to="/">六弦路</RouterLink>
        <button type="button" class="menu-button" :aria-expanded="menuOpen" aria-controls="path" @click="menuOpen = !menuOpen">{{ menuOpen ? '關閉' : '課程' }}</button>
      </div>
      <nav id="path" aria-label="課程">
        <div v-for="(stage, s) in STAGES" :key="stage.title" class="nav-stage">
          <p>{{ s + 1 }}　{{ stage.title }}</p>
          <ul>
            <li v-for="l in stage.lessons" :key="l.id">
              <RouterLink :to="`/${l.id}`" :data-done="done.includes(l.id) || undefined">
                <i aria-hidden="true" />{{ l.title }}<span v-if="done.includes(l.id)" class="sr">（已完成）</span>
              </RouterLink>
            </li>
          </ul>
        </div>
        <p class="side-progress">完成 {{ doneCount }} / {{ LESSONS.length }} 課</p>
      </nav>
    </header>

    <main ref="main" tabindex="-1">
      <article v-if="lesson">
        <header class="lesson-head">
          <h1>{{ lesson.title }}</h1>
          <p>學會之後：{{ lesson.goal }}</p>
        </header>
        <RouterView />
        <footer class="lesson-foot">
          <label class="check"><input v-model="done" type="checkbox" :value="lesson.id" />這一課學會了</label>
          <RouterLink v-if="next" class="button" :to="`/${next.id}`">下一課：{{ next.title }}</RouterLink>
          <RouterLink v-else class="button" to="/song">再抓一首歌</RouterLink>
        </footer>
      </article>
      <RouterView v-else />
    </main>
  </div>
</template>
