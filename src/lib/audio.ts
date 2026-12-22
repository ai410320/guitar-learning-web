/** 用 Karplus–Strong 演算法即時合成撥弦聲，不需要任何音檔。 */

let ctx: AudioContext | null = null
let master: GainNode
const buffers = new Map<number, { buffer: AudioBuffer; rate: number }>()
const active = new Set<AudioScheduledSourceNode>()

export function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext()
    const limiter = ctx.createDynamicsCompressor()
    master = ctx.createGain()
    master.gain.value = 0.7
    master.connect(limiter).connect(ctx.destination)
  }
  // 瀏覽器要求使用者互動後才能發聲，所以每次都確認一次
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function stringBuffer(ac: AudioContext, midi: number) {
  const cached = buffers.get(midi)
  if (cached) return cached
  const freq = 440 * 2 ** ((midi - 69) / 12)
  const sr = ac.sampleRate
  const period = Math.max(2, Math.round(sr / freq - 0.5))
  const buffer = ac.createBuffer(1, Math.floor(sr * 3), sr)
  const data = buffer.getChannelData(0)
  let last = 0
  let mean = 0
  for (let i = 0; i < period; i++) {
    last = 0.5 * last + 0.5 * (Math.random() * 2 - 1)
    data[i] = last
    mean += last / period
  }
  for (let i = 0; i < period; i++) data[i] -= mean
  for (let i = period; i < data.length; i++) {
    const prev = i === period ? data[0] : data[i - period - 1]
    data[i] = 0.998 * 0.5 * (data[i - period] + prev)
  }
  let peak = 0
  for (let i = 0; i < period; i++) peak = Math.max(peak, Math.abs(data[i]))
  for (let i = 0; i < data.length; i++) data[i] /= peak
  // 週期只能是整數個取樣點，用播放速率補回誤差，音才會準
  const entry = { buffer, rate: freq / (sr / (period + 0.5)) }
  buffers.set(midi, entry)
  return entry
}

function track(node: AudioScheduledSourceNode) {
  active.add(node)
  node.onended = () => active.delete(node)
}

export function pluck(midi: number, when = 0, gain = 0.5, duration = 2.5) {
  const ac = audio()
  const t = Math.max(when, ac.currentTime)
  const { buffer, rate } = stringBuffer(ac, midi)
  const src = ac.createBufferSource()
  const amp = ac.createGain()
  src.buffer = buffer
  src.playbackRate.value = rate
  amp.gain.setValueAtTime(gain, t)
  amp.gain.setValueAtTime(gain, t + duration)
  amp.gain.linearRampToValueAtTime(0, t + duration + 0.08)
  src.connect(amp).connect(master)
  src.start(t)
  src.stop(t + duration + 0.1)
  track(src)
}

export function strum(midis: number[], when = 0, gain = 0.3, duration = 2.5, spread = 0.022) {
  const start = Math.max(when, audio().currentTime)
  midis.forEach((m, i) => pluck(m, start + i * spread, gain, duration))
}

export const arpeggio = (midis: number[]) => strum(midis, 0, 0.45, 2.5, 0.32)

export function click(when: number, accent: boolean) {
  const ac = audio()
  const osc = ac.createOscillator()
  const amp = ac.createGain()
  osc.frequency.value = accent ? 1600 : 1050
  amp.gain.setValueAtTime(accent ? 0.22 : 0.13, when)
  amp.gain.exponentialRampToValueAtTime(0.001, when + 0.05)
  osc.connect(amp).connect(master)
  osc.start(when)
  osc.stop(when + 0.06)
  track(osc)
}

export function stopAll() {
  for (const node of active) {
    try {
      node.stop()
    } catch {
      /* 已經停止 */
    }
  }
  active.clear()
}
