import { OPEN_MIDI, chordTones, mod, pcOf, scaleOf, toneOf } from './music'
import { STEPS, type Song } from './songs'

/** 旋律可用的音：調內音階一個八度，加上調外和弦的組成音與已經寫下的音。由低到高。 */
export function melodyRows(song: Song): number[] {
  const low = 52 + mod(pcOf(song.key.tonic) - 4, 12)
  const pcs = new Set(scaleOf(song.key).map(pcOf))
  for (const c of song.chords) for (const t of chordTones(c)) pcs.add(t.pc)
  const rows = new Set<number>()
  for (let m = low; m <= low + 12; m++) if (pcs.has(mod(m, 12))) rows.add(m)
  for (const m of song.melody) if (m !== null) rows.add(m)
  return [...rows].sort((a, b) => a - b)
}

const RHYTHMS = [
  [1, 0, 1, 0, 1, 0, 1, 0],
  [1, 0, 0, 1, 0, 0, 1, 0],
  [1, 0, 1, 1, 0, 0, 1, 0],
  [1, 0, 0, 0, 1, 0, 1, 1],
]
const ENDING = [1, 0, 1, 0, 1, 0, 0, 0]

/**
 * 產生一條簡單旋律：
 * 第 1、3 拍落在和弦音，其餘用上下鄰音串起來；節奏每兩小節重複，最後一句留白。
 */
export function generateMelody(song: Song, random = Math.random): (number | null)[] {
  const bars = song.chords.length
  if (bars === 0) return []
  const scale = new Set(scaleOf(song.key).map(pcOf))
  const rows = melodyRows({ ...song, melody: [] })
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)]
  const motif = [pick(RHYTHMS), pick(RHYTHMS)]
  const tonic = pcOf(song.key.tonic)
  const out: (number | null)[] = []
  let prev = rows[Math.floor(rows.length / 2)]

  song.chords.forEach((chord, bar) => {
    const last = bar === bars - 1
    const rhythm = last ? ENDING : motif[bar % 2]
    const tones = rows.filter((m) => toneOf(chord, m))
    const passing = rows.filter((m) => scale.has(mod(m, 12)) || toneOf(chord, m))
    for (let i = 0; i < STEPS; i++) {
      if (!rhythm[i]) {
        out.push(null)
        continue
      }
      const strong = i % 4 === 0
      const pool = strong ? tones : passing
      const near = pool
        .filter((m) => m !== prev)
        .sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev))
        .slice(0, strong ? 3 : 2)
      let note = pick(near)
      if (last && i === 4) note = tones.find((m) => mod(m, 12) === tonic) ?? note
      out.push(note)
      prev = note
    }
  })
  return out
}

/** 換算成最靠近琴頭的弦與格 */
export function toPosition(midi: number): { string: number; fret: number } {
  for (let s = OPEN_MIDI.length - 1; s >= 0; s--)
    if (midi >= OPEN_MIDI[s]) return { string: s, fret: midi - OPEN_MIDI[s] }
  return { string: 0, fret: 0 }
}

/** 六線譜文字，每行 barsPerLine 小節，最上面是第 1 弦 */
export function toTab(song: Song, chordLabel: (bar: number) => string, barsPerLine = 4): string {
  const width = STEPS * 3
  const blocks: string[] = []
  for (let start = 0; start < song.chords.length; start += barsPerLine) {
    const bars = song.chords.slice(start, start + barsPerLine).map((_, i) => start + i)
    const head = '   ' + bars.map((b) => chordLabel(b).padEnd(width + 1)).join('')
    const lines = ['e', 'B', 'G', 'D', 'A', 'E'].map((name, row) => {
      const cells = bars.map((b) =>
        Array.from({ length: STEPS }, (_, i) => {
          const midi = song.melody[b * STEPS + i]
          if (midi === null || midi === undefined) return '---'
          const p = toPosition(midi)
          return (p.string === 5 - row ? String(p.fret) : '').padEnd(3, '-')
        }).join(''),
      )
      return `${name} |${cells.join('|')}|`
    })
    blocks.push([head.trimEnd(), ...lines].join('\n'))
  }
  return blocks.join('\n\n')
}
