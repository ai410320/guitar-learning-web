import { computed } from 'vue'
import { PRESETS, newSong, type Song } from '../lib/songs'
import { useStored } from './useStored'

// 放在模組層級：抓歌工作台與旋律工作台共用同一份歌曲
const state = useStored('songs', () => {
  const first = newSong(PRESETS[0])
  return { songs: [first], current: first.id }
})

const songs = computed(() => state.value.songs)
/** 目前的歌。它是響應式物件，可以直接改欄位或用 v-model 綁定 */
const song = computed<Song>(() => songs.value.find((s) => s.id === state.value.current) ?? songs.value[0])
const currentId = computed({
  get: () => song.value.id,
  set: (id) => (state.value.current = id),
})

function add(s: Song) {
  state.value.songs.push(s)
  state.value.current = s.id
}

function remove() {
  const rest = songs.value.filter((s) => s.id !== song.value.id)
  state.value.songs = rest.length ? rest : [newSong()]
  state.value.current = state.value.songs[state.value.songs.length - 1].id
}

/** 套用 addBar、removeBar 這類「舊歌 → 新歌」的純函式 */
function update(fn: (s: Song) => Song) {
  Object.assign(song.value, fn(song.value))
}

export const useSongs = () => ({ songs, song, currentId, add, remove, update })
