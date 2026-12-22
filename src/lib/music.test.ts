import { describe, expect, it } from 'vitest'
import { generateMelody, melodyRows, toPosition, toTab } from './melody'
import {
  MAJOR_KEYS,
  MINOR_KEYS,
  OPEN_MIDI,
  QUALITIES,
  QUALITY_LIST,
  SHARP_NAMES,
  chordName,
  chordTones,
  diatonic,
  guessKeys,
  keyName,
  mod,
  romanOf,
  scaleOf,
  shapeMidis,
  shapesFor,
  toneOf,
  type Chord,
  type Quality,
} from './music'
import { PRESETS, STEPS, addBar, newSong, removeBar } from './songs'

const c = (root: string, quality: Quality = 'maj'): Chord => ({ root, quality })
const names = (list: Chord[]) => list.map(chordName).join(' ')

describe('拼音與和弦', () => {
  it('用正確的字母拼出和弦音', () => {
    expect(chordTones(c('E')).map((t) => t.name)).toEqual(['E', 'G#', 'B'])
    expect(chordTones(c('C', 'min')).map((t) => t.name)).toEqual(['C', 'Eb', 'G'])
    expect(chordTones(c('G', '7')).map((t) => t.name)).toEqual(['G', 'B', 'D', 'F'])
  })
  it('音階每個字母只出現一次', () => {
    expect(scaleOf({ tonic: 'F', mode: 'major' })).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E'])
    for (const tonic of MAJOR_KEYS)
      expect(new Set(scaleOf({ tonic, mode: 'major' }).map((n) => n[0])).size).toBe(7)
    for (const tonic of MINOR_KEYS)
      expect(new Set(scaleOf({ tonic, mode: 'minor' }).map((n) => n[0])).size).toBe(7)
  })
  it('調內和弦與級數', () => {
    const g = diatonic({ tonic: 'G', mode: 'major' })
    expect(names(g.map((d) => d.chord))).toBe('G Am Bm C D Em F♯dim')
    expect(g.map((d) => d.roman)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'])
    expect(diatonic({ tonic: 'A', mode: 'minor' }).map((d) => d.roman)).toEqual(['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'])
    expect(romanOf(c('Bb'), { tonic: 'C', mode: 'major' })).toBe('♭VII')
  })
})

describe('指型', () => {
  it('每個和弦的每個按法都只含和弦音，且最低音是根音', () => {
    for (const root of SHARP_NAMES)
      for (const quality of QUALITY_LIST) {
        const chord = c(root, quality)
        const shapes = shapesFor(chord)
        expect(shapes.length, chordName(chord)).toBeGreaterThan(0)
        for (const s of shapes) {
          const midis = shapeMidis(s)
          const roles = midis.map((m) => toneOf(chord, m)?.role)
          expect(roles, `${chordName(chord)} ${s.name}`).not.toContain(undefined)
          expect(roles[0], `${chordName(chord)} ${s.name}`).toBe('root')
          expect(roles).toContain('third')
          if (QUALITIES[quality].intervals.length === 4) expect(roles).toContain('seventh')
        }
      }
  })
  it('按著的弦才有手指編號', () => {
    for (const root of SHARP_NAMES)
      for (const quality of QUALITY_LIST)
        for (const s of shapesFor(c(root, quality)))
          s.frets.forEach((f, i) => f > 0 && expect(s.fingers[i], `${root}${quality} ${s.name}`).toBeGreaterThan(0))
  })
})

describe('反推調性', () => {
  it.each([
    [[c('C'), c('G'), c('A', 'min'), c('F')], 'C 大調'],
    [[c('A', 'min'), c('F'), c('C'), c('G')], 'A 小調'],
    [[c('G'), c('D'), c('E', 'min'), c('C')], 'G 大調'],
    [[c('A', 'min'), c('D', 'min'), c('E', '7'), c('A', 'min')], 'A 小調'],
    [[c('D', 'm7'), c('G', '7'), c('C', 'maj7')], 'C 大調'],
  ])('%#', (chords, expected) => {
    expect(keyName(guessKeys(chords)[0].key)).toBe(expected)
  })
})

describe('旋律', () => {
  it('強拍永遠是和弦音，音都在可用範圍內', () => {
    for (const preset of PRESETS)
      for (let n = 0; n < 50; n++) {
        const song = newSong(preset)
        const melody = generateMelody(song)
        const rows = melodyRows(song)
        expect(melody).toHaveLength(song.chords.length * STEPS)
        melody.forEach((m, i) => {
          if (m === null) return
          expect(rows).toContain(m)
          if (i % 4 === 0) expect(toneOf(song.chords[Math.floor(i / STEPS)], m)).toBeDefined()
        })
      }
  })
  it('弦格位置換算回來音高相同', () => {
    for (const tonic of MAJOR_KEYS)
      for (const m of melodyRows({ ...newSong(), key: { tonic, mode: 'major' } })) {
        const p = toPosition(m)
        expect(OPEN_MIDI[p.string] + p.fret).toBe(m)
        expect(p.fret).toBeLessThanOrEqual(12)
      }
  })
  it('增減小節時旋律跟著對齊', () => {
    let song = addBar(newSong(PRESETS[0]), c('G'))
    expect(song.melody).toHaveLength(5 * STEPS)
    song = { ...song, melody: song.melody.map((_, i) => 60 + Math.floor(i / STEPS)) }
    song = removeBar(song, 1)
    expect(song.melody.filter((_, i) => i % STEPS === 0)).toEqual([60, 62, 63, 64])
  })
  it('六線譜每行等寬', () => {
    const song = newSong(PRESETS[2])
    const tab = toTab({ ...song, melody: generateMelody(song) }, (b) => chordName(song.chords[b]))
    const lines = tab.split('\n').filter((l) => l.includes('|'))
    expect(lines).toHaveLength(12)
    expect(new Set(lines.map((l) => l.length)).size).toBe(1)
    expect(mod(-1, 12)).toBe(11)
  })
})
