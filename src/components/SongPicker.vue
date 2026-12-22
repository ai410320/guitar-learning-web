<script setup lang="ts">
import { useSongs } from '../composables/useSongs'
import { newSong } from '../lib/songs'

const { songs, song, currentId, add, remove } = useSongs()
const UNTITLED = '未命名的歌'

function confirmRemove() {
  if (window.confirm(`刪除「${song.value.title || UNTITLED}」？和弦與旋律都會一起刪掉。`)) remove()
}
</script>

<template>
  <div class="song-picker">
    <label>
      <span>目前的歌</span>
      <select v-model="currentId">
        <option v-for="s in songs" :key="s.id" :value="s.id">{{ s.title || UNTITLED }}</option>
      </select>
    </label>
    <button type="button" class="button quiet" @click="add(newSong())">新增空白</button>
    <button type="button" class="button quiet" @click="confirmRemove">刪除</button>
  </div>
</template>
