/** 樂理核心：音名、和弦、調性、指型。全部是純函式，不碰畫面與聲音。 */

export type Quality = 'maj' | 'min' | 'dim' | '7' | 'maj7' | 'm7'
export type Mode = 'major' | 'minor'
export type Role = 'root' | 'third' | 'fifth' | 'seventh'
export type Chord = { root: string; quality: Quality }
export type Key = { tonic: string; mode: Mode }
/** 由第 6 弦（最粗）到第 1 弦；-1 代表不彈 */
export type Shape = { name: string; frets: number[]; fingers: number[]; barre?: number }

export const mod = (n: number, m: number) => ((n % m) + m) % m

const LETTERS = 'CDEFGAB'
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** 標準調弦，第 6 弦到第 1 弦的 MIDI 音高 */
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64]
export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const NATURALS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
export const ROOTS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'Ab', 'A', 'Bb', 'B']
export const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
export const MINOR_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']

export const QUALITIES: Record<
  Quality,
  { label: string; suffix: string; intervals: number[]; steps: number[]; degrees: string[] }
> = {
  maj: { label: '大三和弦', suffix: '', intervals: [0, 4, 7], steps: [0, 2, 4], degrees: ['1', '3', '5'] },
  min: { label: '小三和弦', suffix: 'm', intervals: [0, 3, 7], steps: [0, 2, 4], degrees: ['1', '♭3', '5'] },
  dim: { label: '減三和弦', suffix: 'dim', intervals: [0, 3, 6], steps: [0, 2, 4], degrees: ['1', '♭3', '♭5'] },
  '7': { label: '屬七和弦', suffix: '7', intervals: [0, 4, 7, 10], steps: [0, 2, 4, 6], degrees: ['1', '3', '5', '♭7'] },
  maj7: { label: '大七和弦', suffix: 'maj7', intervals: [0, 4, 7, 11], steps: [0, 2, 4, 6], degrees: ['1', '3', '5', '7'] },
  m7: { label: '小七和弦', suffix: 'm7', intervals: [0, 3, 7, 10], steps: [0, 2, 4, 6], degrees: ['1', '♭3', '5', '♭7'] },
}
/** 選單順序。不能用 Object.keys：'7' 這種數字鍵會被排到最前面 */
export const QUALITY_LIST: Quality[] = ['maj', 'min', 'dim', '7', 'maj7', 'm7']
export const ROLES: Role[] = ['root', 'third', 'fifth', 'seventh']

export function pcOf(name: string): number {
  let pc = LETTER_PC[name[0]]
  for (const c of name.slice(1)) pc += c === '#' ? 1 : -1
  return mod(pc, 12)
}

/** 從根音往上數 semitones 個半音、steps 個字母，得到正確拼法（例：E 的大三度是 G#，不是 Ab） */
export function spell(root: string, semitones: number, steps: number): string {
  const letter = LETTERS[(LETTERS.indexOf(root[0]) + steps) % 7]
  const target = mod(pcOf(root) + semitones, 12)
  const diff = mod(target - LETTER_PC[letter] + 6, 12) - 6
  return letter + (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff))
}

export const pretty = (name: string) => name.replace(/#/g, '♯').replace(/b/g, '♭')
export const chordName = (c: Chord) => pretty(c.root) + QUALITIES[c.quality].suffix
export const sameChord = (a: Chord, b: Chord) => pcOf(a.root) === pcOf(b.root) && a.quality === b.quality

export function chordTones(c: Chord) {
  const q = QUALITIES[c.quality]
  return q.intervals.map((semi, i) => ({
    name: spell(c.root, semi, q.steps[i]),
    pc: mod(pcOf(c.root) + semi, 12),
    role: ROLES[i],
    degree: q.degrees[i],
    semitones: semi,
  }))
}

export const toneOf = (c: Chord, midi: number) => chordTones(c).find((t) => t.pc === mod(midi, 12))

const SCALES: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
}
const TRIADS: Record<Mode, Quality[]> = {
  major: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
  minor: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
}
/** null：該級的七和弦（半減七）不在本站的和弦種類內 */
const SEVENTHS: Record<Mode, (Quality | null)[]> = {
  major: ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', null],
  minor: ['m7', null, 'maj7', 'm7', 'm7', 'maj7', '7'],
}
export type Func = '家' | '出走' | '緊張'
const FUNCS: Record<Mode, Func[]> = {
  major: ['家', '出走', '家', '出走', '緊張', '家', '緊張'],
  minor: ['家', '出走', '家', '出走', '緊張', '出走', '緊張'],
}

export const scaleOf = (k: Key) => SCALES[k.mode].map((s, i) => spell(k.tonic, s, i))
export const keyName = (k: Key) => `${pretty(k.tonic)} ${k.mode === 'major' ? '大調' : '小調'}`

export function diatonic(k: Key) {
  return scaleOf(k).map((root, i) => {
    const chord: Chord = { root, quality: TRIADS[k.mode][i] }
    return { chord, roman: romanOf(chord, k), func: FUNCS[k.mode][i] }
  })
}

const DEGREE_NAMES: Record<Mode, string[]> = {
  major: ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'],
  minor: ['I', '♭II', 'II', 'III', '♯III', 'IV', '♯IV', 'V', 'VI', '♯VI', 'VII', '♯VII'],
}
const triadOf = (q: Quality): Quality => (q === '7' || q === 'maj7' ? 'maj' : q === 'm7' ? 'min' : q)

export function romanOf(c: Chord, k: Key): string {
  const base = DEGREE_NAMES[k.mode][mod(pcOf(c.root) - pcOf(k.tonic), 12)]
  const triad = triadOf(c.quality)
  const cased = triad === 'maj' ? base : base.toLowerCase()
  const tail = c.quality === 'dim' ? '°' : c.quality === 'maj7' ? 'maj7' : c.quality === '7' || c.quality === 'm7' ? '7' : ''
  return cased + tail
}

/** 這個和弦與調性的吻合度：1 完全在調內、0.5 三和弦在調內但七音不在、0 調外 */
function fit(c: Chord, k: Key): number {
  const degree = SCALES[k.mode].indexOf(mod(pcOf(c.root) - pcOf(k.tonic), 12))
  if (degree < 0) return 0
  const triad = triadOf(c.quality)
  // 小調常把 v 換成大三和弦 V 或 V7，視為調內
  if (k.mode === 'minor' && degree === 4 && triad === 'maj') return c.quality === 'maj7' ? 0 : 0.9
  if (TRIADS[k.mode][degree] !== triad) return 0
  if (c.quality === triad) return 1
  return SEVENTHS[k.mode][degree] === c.quality ? 1 : 0.5
}

export type KeyGuess = { key: Key; score: number; inKey: number; outside: Chord[] }

/** 由聽到的和弦反推調性。開頭與結尾常落在主和弦，所以各給一點加分。 */
export function guessKeys(chords: Chord[]): KeyGuess[] {
  if (chords.length === 0) return []
  const unique = chords.filter((c, i) => chords.findIndex((d) => sameChord(c, d)) === i)
  const keys: Key[] = [
    ...MAJOR_KEYS.map((tonic) => ({ tonic, mode: 'major' as const })),
    ...MINOR_KEYS.map((tonic) => ({ tonic, mode: 'minor' as const })),
  ]
  const isTonic = (c: Chord, k: Key) =>
    pcOf(c.root) === pcOf(k.tonic) && triadOf(c.quality) === TRIADS[k.mode][0]
  return keys
    .map((key) => {
      const outside = unique.filter((c) => fit(c, key) === 0)
      let score = unique.reduce((sum, c) => sum + fit(c, key), 0) / unique.length
      if (isTonic(chords[0], key)) score += 0.15
      if (isTonic(chords[chords.length - 1], key)) score += 0.1
      return { key, score, inKey: unique.length - outside.length, outside }
    })
    .sort((a, b) => b.score - a.score)
}

/* ---------- 指型 ---------- */

const open = (root: string, quality: Quality, frets: number[], fingers: number[]) => ({
  root,
  quality,
  shape: { name: '開放指型', frets, fingers } as Shape,
})
const X = -1
export const OPEN_SHAPES = [
  open('C', 'maj', [X, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]),
  open('A', 'maj', [X, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]),
  open('G', 'maj', [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]),
  open('E', 'maj', [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]),
  open('D', 'maj', [X, X, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]),
  open('A', 'min', [X, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]),
  open('E', 'min', [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]),
  open('D', 'min', [X, X, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]),
  open('C', '7', [X, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]),
  open('A', '7', [X, 0, 2, 0, 2, 0], [0, 0, 1, 0, 2, 0]),
  open('G', '7', [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]),
  open('E', '7', [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]),
  open('D', '7', [X, X, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]),
  open('B', '7', [X, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]),
  open('C', 'maj7', [X, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0]),
  open('F', 'maj7', [X, X, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0]),
  open('G', 'maj7', [3, 2, 0, 0, 0, 2], [3, 2, 0, 0, 0, 1]),
  open('A', 'm7', [X, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]),
  open('E', 'm7', [0, 2, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0]),
  open('D', 'm7', [X, X, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1]),
]

type Movable = { frets: number[]; fingers: number[]; barre: boolean }
export const E_SHAPES: Partial<Record<Quality, Movable>> = {
  maj: { frets: [0, 2, 2, 1, 0, 0], fingers: [1, 3, 4, 2, 1, 1], barre: true },
  min: { frets: [0, 2, 2, 0, 0, 0], fingers: [1, 3, 4, 1, 1, 1], barre: true },
  '7': { frets: [0, 2, 0, 1, 0, 0], fingers: [1, 3, 1, 2, 1, 1], barre: true },
  m7: { frets: [0, 2, 0, 0, 0, 0], fingers: [1, 3, 1, 1, 1, 1], barre: true },
}
export const A_SHAPES: Partial<Record<Quality, Movable>> = {
  maj: { frets: [X, 0, 2, 2, 2, 0], fingers: [0, 1, 2, 3, 4, 1], barre: true },
  min: { frets: [X, 0, 2, 2, 1, 0], fingers: [0, 1, 3, 4, 2, 1], barre: true },
  '7': { frets: [X, 0, 2, 0, 2, 0], fingers: [0, 1, 3, 1, 4, 1], barre: true },
  m7: { frets: [X, 0, 2, 0, 1, 0], fingers: [0, 1, 3, 1, 2, 1], barre: true },
  maj7: { frets: [X, 0, 2, 1, 2, 0], fingers: [0, 1, 3, 2, 4, 1], barre: true },
  dim: { frets: [X, 0, 1, 2, 1, X], fingers: [0, 1, 2, 4, 3, 0], barre: false },
}

export function moveShape(m: Movable, fret: number, name: string): Shape {
  return {
    name,
    frets: m.frets.map((f) => (f < 0 ? f : f + fret)),
    fingers: m.fingers,
    barre: m.barre && fret > 0 ? fret : undefined,
  }
}

/** 一個和弦的所有按法，好按的排前面 */
export function shapesFor(c: Chord): Shape[] {
  const pc = pcOf(c.root)
  const result = OPEN_SHAPES.filter((o) => pcOf(o.root) === pc && o.quality === c.quality).map((o) => o.shape)
  const movable: { fret: number; shape: Shape }[] = []
  for (const [table, stringPc, label] of [
    [E_SHAPES, 4, 'E 型'],
    [A_SHAPES, 9, 'A 型'],
  ] as const) {
    const m = table[c.quality]
    if (!m) continue
    const fret = mod(pc - stringPc, 12)
    if (fret === 0 && result.length > 0) continue
    movable.push({ fret, shape: moveShape(m, fret, fret ? `${label}・第 ${fret} 格` : '開放指型') })
  }
  movable.sort((a, b) => a.fret - b.fret)
  return [...result, ...movable.map((m) => m.shape)]
}

export const shapeMidis = (s: Shape) =>
  s.frets.flatMap((f, i) => (f < 0 ? [] : [OPEN_MIDI[i] + f]))
export const voicing = (c: Chord) => shapeMidis(shapesFor(c)[0])
