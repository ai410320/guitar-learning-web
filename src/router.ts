import { createRouter, createWebHashHistory } from 'vue-router'
import HomePage from './HomePage.vue'
import { LESSONS } from './lessons'

// 用 hash 模式，放到任何靜態空間都不需要設定伺服器轉址
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    ...LESSONS.map((l) => ({ path: `/${l.id}`, name: l.id, component: l.component })),
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
})

router.afterEach((to) => {
  const lesson = LESSONS.find((l) => l.id === to.name)
  document.title = lesson ? `${lesson.title}｜六弦路` : '六弦路｜從和弦到旋律'
})
