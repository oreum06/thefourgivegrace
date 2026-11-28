// 처음 들어갈 때 흐르는 노래 (public/sfx/title.mp3)
// 브라우저는 사용자가 한 번 누르기 전에는 소리를 막는 경우가 많아요 → 막히면 누를 때 다시 재생
import { isMuted } from './sfx.js'

let audio = null
let fadeTimer = null
const listeners = new Set()
const emit = () => listeners.forEach((f) => f(isPlaying()))

export const isPlaying = () => !!audio && !audio.paused && !audio.ended

export function onMusicChange(f) { listeners.add(f); return () => listeners.delete(f) }

export async function playTitle() {
  if (isMuted()) return false
  try {
    if (!audio) {
      audio = new Audio('sfx/title.mp3')
      audio.preload = 'auto'
      audio.volume = 0.55
      audio.addEventListener('play', emit)
      audio.addEventListener('pause', emit)
      audio.addEventListener('ended', emit)
    }
    if (isPlaying()) return true
    clearInterval(fadeTimer)
    audio.volume = 0.55
    await audio.play()
    return true
  } catch { return false } // 자동 재생이 막힘
}

export function stopTitle(fadeMs = 1200) {
  if (!audio || audio.paused) return
  clearInterval(fadeTimer)
  const step = audio.volume / Math.max(1, fadeMs / 50)
  fadeTimer = setInterval(() => {
    if (audio.volume - step <= 0.01) { clearInterval(fadeTimer); audio.pause(); audio.volume = 0.55 }
    else audio.volume -= step
  }, 50)
}
