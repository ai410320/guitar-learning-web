import { OPEN_MIDI, pretty, toneOf, type Chord, type Role, type Shape } from './music'

/** 指板上的一個標記 */
export type Mark = { string: number; fret: number; label: string; role?: Role | 'wrong' }

export const FRETS = 12

/** 某個和弦的組成音在整支指板上的位置 */
export function chordMarks(chord: Chord): Mark[] {
  return OPEN_MIDI.flatMap((open, string) =>
    Array.from({ length: FRETS + 1 }, (_, fret) => {
      const tone = toneOf(chord, open + fret)
      return tone ? [{ string, fret, role: tone.role, label: pretty(tone.name) }] : []
    }).flat(),
  )
}

/** 某個按法實際按到（或彈空弦）的位置 */
export function shapeMarks(chord: Chord, shape: Shape): Mark[] {
  return shape.frets.flatMap((fret, string) => {
    const tone = fret < 0 ? undefined : toneOf(chord, OPEN_MIDI[string] + fret)
    return tone ? [{ string, fret, role: tone.role, label: pretty(tone.name) }] : []
  })
}
