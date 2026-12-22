export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]

/** 隨機挑一個，但不和 current 重複 */
export const pickOther = <T>(list: readonly T[], current: T): T => pick(list.filter((x) => x !== current))
