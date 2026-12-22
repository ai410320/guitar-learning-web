# guitar-learning-web

「六弦路」：一步一步學吉他的網站。從和弦的邏輯、按法，到抓歌的和弦進行，最後用抓到的進行做出簡單旋律。

線上版：<https://ai410320.github.io/guitar-learning-web/>

## 開發

```bash
npm install
npm run dev      # 開發伺服器
npm test         # 樂理與旋律測試
npm run build    # 型別檢查 + 打包到 dist/
npm run deploy   # 測試、打包，並發佈到 GitHub Pages（gh-pages 分支）
```

使用 Vue 3、vue-router、TypeScript 與 Vite，需要 Node 20.19 以上。純前端，沒有後端；進度與歌曲存在瀏覽器的 localStorage。

## 課程

| 階段 | 課程 |
| --- | --- |
| 1 和弦的邏輯 | 指板上的音、和弦怎麼組成 |
| 2 和弦的按法 | 開放和弦、封閉和弦、換和弦練習 |
| 3 抓歌的和弦進行 | 調與家族和弦、聽力練習、抓歌工作台 |
| 4 做出旋律 | 旋律工作台（格子、伴奏、六線譜） |

## 結構

- `src/lib/`：與框架無關的邏輯
  - `music.ts`：樂理（音名、和弦、指型、級數、反推調性）
  - `melody.ts`：旋律可用音、自動產生、六線譜
  - `songs.ts`：歌曲資料與常見進行
  - `audio.ts`：Web Audio 撥弦合成
- `src/composables/`：`useLoop`（節拍迴圈）、`useSongs`（歌曲）、`useProgress`（學習進度）、`useStored`（存進 localStorage 的 ref）
- `src/components/`：指板、和弦圖、旋律格子等共用元件
- `src/lessons/`：每課一個 `.vue`，課程順序與路由都由 `index.ts` 決定

TypeScript 固定在 6.x，因為 `vue-tsc` 還不支援 7。
