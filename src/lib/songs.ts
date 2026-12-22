import type { Chord, Key, Quality } from './music'

/** 每小節 8 格（八分音符） */
export const STEPS = 8

export type Song = {
  id: string
  title: string
  key: Key
  bpm: number
  /** 一個和弦佔一小節 */
  chords: Chord[]
  /** 每格一個 MIDI 音高，null 為休止；長度 = chords.length * STEPS */
  melody: (number | null)[]
}

/** 'G D Em C7' → 和弦陣列 */
export const parseChords = (text: string): Chord[] =>
  text.split(' ').map((s) => {
    const m = /^([A-G][#b]?)(.*)$/.exec(s)!
    return { root: m[1], quality: ({ '': 'maj', m: 'min' }[m[2]] ?? m[2]) as Quality }
  })

export const PRESETS: { name: string; note: string; key: Key; bpm: number; chords: Chord[] }[] = [
  { name: '流行四和弦', note: 'I–V–vi–IV，流行歌最常見的走法', key: { tonic: 'G', mode: 'major' }, bpm: 88, chords: parseChords('G D Em C') },
  { name: '50 年代抒情', note: 'I–vi–IV–V，老派情歌的味道', key: { tonic: 'C', mode: 'major' }, bpm: 80, chords: parseChords('C Am F G') },
  { name: '卡農進行', note: 'I–V–vi–iii–IV–I–IV–V，八小節一循環', key: { tonic: 'D', mode: 'major' }, bpm: 76, chords: parseChords('D A Bm F#m G D G A') },
  { name: '小調循環', note: 'i–VI–III–VII，帶點憂鬱', key: { tonic: 'A', mode: 'minor' }, bpm: 84, chords: parseChords('Am F C G') },
]

const emptyMelody = (bars: number) => Array<number | null>(bars * STEPS).fill(null)

export function newSong(from?: (typeof PRESETS)[number]): Song {
  const chords = [...(from?.chords ?? [])]
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: from?.name ?? '未命名的歌',
    key: { ...(from?.key ?? { tonic: 'C', mode: 'major' }) },
    bpm: from?.bpm ?? 90,
    chords,
    melody: emptyMelody(chords.length),
  }
}

export const addBar = (s: Song, chord: Chord): Song => ({
  ...s,
  chords: [...s.chords, chord],
  melody: [...s.melody, ...emptyMelody(1)],
})

export const removeBar = (s: Song, bar: number): Song => ({
  ...s,
  chords: s.chords.filter((_, i) => i !== bar),
  melody: s.melody.filter((_, i) => Math.floor(i / STEPS) !== bar),
})
