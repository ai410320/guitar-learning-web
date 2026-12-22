import type { Component } from 'vue'
import BarreLesson from './BarreLesson.vue'
import EarLesson from './EarLesson.vue'
import KeyLesson from './KeyLesson.vue'
import MelodyLesson from './MelodyLesson.vue'
import NotesLesson from './NotesLesson.vue'
import OpenChordsLesson from './OpenChordsLesson.vue'
import SongLesson from './SongLesson.vue'
import SwitchingLesson from './SwitchingLesson.vue'
import TriadsLesson from './TriadsLesson.vue'

export type Lesson = { id: string; title: string; goal: string; component: Component }
export type Stage = { title: string; summary: string; lessons: Lesson[] }

export const STAGES: Stage[] = [
  {
    title: '和弦的邏輯',
    summary: '先知道和弦為什麼長這樣，之後就不用死背。',
    lessons: [
      { id: 'notes', title: '認識指板上的音', goal: '能從空弦推算出任何一格的音名。', component: NotesLesson },
      { id: 'triads', title: '和弦怎麼組成', goal: '給你一個根音，就能自己拼出大三與小三和弦。', component: TriadsLesson },
    ],
  },
  {
    title: '和弦的按法',
    summary: '把學到的音放到手指上，再練到能順順地換。',
    lessons: [
      { id: 'open', title: '開放和弦', goal: '按響八個最常用的和弦。', component: OpenChordsLesson },
      { id: 'barre', title: '封閉和弦', goal: '用兩種手型，在琴頸上找到任何和弦。', component: BarreLesson },
      { id: 'switching', title: '換和弦練習', goal: '跟著節拍器換和弦，不中斷。', component: SwitchingLesson },
    ],
  },
  {
    title: '抓歌的和弦進行',
    summary: '把範圍縮到七個和弦，再用耳朵一個一個確認。',
    lessons: [
      { id: 'key', title: '調與家族和弦', goal: '知道一個調裡有哪些和弦，以及它們各自的感覺。', component: KeyLesson },
      { id: 'ear', title: '用耳朵聽出進行', goal: '聽四小節，說出每小節是哪個和弦。', component: EarLesson },
      { id: 'song', title: '抓一首真正的歌', goal: '完整記下一段歌的和弦進行和調性。', component: SongLesson },
    ],
  },
  {
    title: '做出旋律',
    summary: '用你抓到的進行當底，寫一段自己的旋律。',
    lessons: [
      { id: 'melody', title: '從和弦音長出旋律', goal: '在自己抓的和弦進行上，完成一段能彈的旋律。', component: MelodyLesson },
    ],
  },
]

export const LESSONS = STAGES.flatMap((s) => s.lessons)
