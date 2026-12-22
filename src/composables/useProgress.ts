import { useStored } from './useStored'

// 側邊欄、課程頁與首頁共用；內容是已學會的課程 id
const done = useStored<string[]>('done', () => [])

export const useProgress = () => done
