import { ref, watch, type Ref } from 'vue'

/** 會自動存進 localStorage 的 ref */
export function useStored<T>(name: string, initial: () => T): Ref<T> {
  const key = `six-strings:${name}`
  const value = ref(load()) as Ref<T>

  function load(): T {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial()
    } catch {
      return initial()
    }
  }

  watch(
    value,
    (v) => {
      try {
        localStorage.setItem(key, JSON.stringify(v))
      } catch {
        /* 無痕模式或容量已滿：本次仍可使用，只是不會保存 */
      }
    },
    { deep: true },
  )

  return value
}
