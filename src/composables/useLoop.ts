import { onScopeDispose, ref } from 'vue'
import { audio, stopAll } from '../lib/audio'

type LoopOptions = {
  bpm: () => number
  /** 一圈有幾步 */
  total: () => number
  stepsPerBeat: number
  onStep: (step: number, time: number, stepSeconds: number) => void
  loop?: boolean
}

/**
 * 預先排程的節拍迴圈。bpm 與 total 是 getter，每一步都會重新讀取，
 * 所以播放中改速度或內容，下一步就會生效。元件卸載時自動停止。
 */
export function useLoop({ bpm, total, stepsPerBeat, onStep, loop = true }: LoopOptions) {
  const step = ref(-1)
  const playing = ref(false)
  let interval: number | undefined
  const visual = new Set<number>()

  function clear() {
    window.clearInterval(interval)
    visual.forEach((id) => window.clearTimeout(id))
    visual.clear()
  }

  function stop() {
    clear()
    stopAll()
    playing.value = false
    step.value = -1
  }

  function start() {
    clear()
    stopAll()
    const ac = audio()
    let next = ac.currentTime + 0.12
    let index = 0

    /** 聲音是提早排進去的，畫面要等到真正發聲時才更新 */
    const later = (fn: () => void, at: number) => {
      const id = window.setTimeout(
        () => {
          visual.delete(id)
          fn()
        },
        Math.max(0, (at - ac.currentTime) * 1000),
      )
      visual.add(id)
    }

    const tick = () => {
      while (next < ac.currentTime + 0.15) {
        if (total() === 0) return stop()
        if (index >= total()) {
          if (!loop) {
            window.clearInterval(interval)
            later(() => {
              playing.value = false
              step.value = -1
            }, next)
            return
          }
          index = 0
        }
        const seconds = 60 / bpm() / stepsPerBeat
        const current = index
        onStep(current, next, seconds)
        later(() => (step.value = current), next)
        next += seconds
        index++
      }
    }

    playing.value = true
    interval = window.setInterval(tick, 25)
    tick()
  }

  const toggle = () => (playing.value ? stop() : start())

  onScopeDispose(() => {
    clear()
    stopAll()
  })

  return { step, playing, start, stop, toggle }
}
