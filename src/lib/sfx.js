// 작은 효과음 (고양이 등). 설정에서 끌 수 있어요.
import { store } from './store.js'

const cache = {}
export const isMuted = () => store.get('muted', store.get('settings')?.muted ?? false)
export const setMuted = (m) => store.set('muted', !!m)

export function playSfx(name, volume = 0.6) {
  if (isMuted()) return
  try {
    const a = cache[name] || (cache[name] = new Audio(`sfx/${name}.mp3`))
    a.volume = volume
    a.currentTime = 0
    a.play().catch(() => {})
  } catch { /* 소리 실패는 무시 */ }
}
