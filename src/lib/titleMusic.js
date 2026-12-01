// 음악
// - 타이틀: 첫 화면 로고와 함께 (public/sfx/title.mp3)
// - 배경 음악: 들어간 뒤 목록을 차례로 반복 (「쉴 만한 물가로」 → 「예수 사랑하심은」) — 기본으로 켜짐
// 브라우저는 사용자가 한 번 누르기 전에는 소리를 막는 경우가 많아요 → 첫 터치 때 시작
import { isMuted } from './sfx.js'
import { store } from './store.js'

const VOL = { title: 0.55, bgm: 0.4 }
const DUCK = 0.2 // 목소리 낭독 중: 음악이 목소리 아래에 잔잔히 깔리도록 (목소리보다 약 12dB 작게)
let ducked = false
const tracks = {}
const fades = {}
const listeners = new Set()
const emit = () => listeners.forEach((f) => f(isPlaying()))

export const bgmEnabled = () => store.get('bgm', true)
export const isPlaying = () => Object.values(tracks).some((a) => !a.paused && !a.ended)
export function onMusicChange(f) { listeners.add(f); return () => listeners.delete(f) }

// 배경 음악 목록: 차례로 흐르고 끝나면 처음부터 다시
export const BGM_LIST = [
  { src: 'sfx/bgm.mp3', title: '쉴 만한 물가로' },
  { src: 'sfx/bgm2.mp3', title: '예수 사랑하심은 (자장가)' },
]
let bgmIndex = 0
export const currentBgm = () => BGM_LIST[bgmIndex]

function track(name) {
  if (!tracks[name]) {
    const a = new Audio(name === 'bgm' ? BGM_LIST[bgmIndex].src : `sfx/${name}.mp3`)
    a.preload = name === 'title' ? 'auto' : 'none'
    a.volume = 0
    for (const ev of ['play', 'pause', 'ended']) a.addEventListener(ev, emit)
    if (name === 'bgm') {
      // 한 곡이 끝나면 다음 곡으로 (지금 음량 그대로 이어서)
      a.addEventListener('ended', () => {
        bgmIndex = (bgmIndex + 1) % BGM_LIST.length
        a.src = BGM_LIST[bgmIndex].src
        a.play().catch(() => {})
      })
    }
    tracks[name] = a
  }
  return tracks[name]
}

function fade(name, to, ms, then) {
  const a = tracks[name]
  if (!a) return
  clearInterval(fades[name])
  const from = a.volume
  const steps = Math.max(1, Math.round(ms / 50))
  let i = 0
  fades[name] = setInterval(() => {
    i++
    a.volume = Math.min(1, Math.max(0, from + ((to - from) * i) / steps))
    if (i >= steps) { clearInterval(fades[name]); then?.() }
  }, 50)
}

async function start(name) {
  const a = track(name)
  if (!a.paused && !a.ended) return true
  try {
    a.volume = 0
    await a.play()
    fade(name, ducked ? DUCK : VOL[name], 1200)
    return true
  } catch { return false } // 자동 재생이 막힘
}

function stop(name, ms = 1200) {
  const a = tracks[name]
  if (!a || a.paused) return
  fade(name, 0, ms, () => a.pause())
}

// 첫 화면: 타이틀 노래
export function playTitle() {
  if (isMuted()) return Promise.resolve(false)
  return start('title')
}

// 로고를 누를 때
// - 타이틀이 이미 흐르는 중이면 → 바로 배경 음악으로 부드럽게 넘어감
// - 자동 재생이 막혀 타이틀을 못 들었으면 → 지금 타이틀을 틀고, 끝나면 배경 음악으로
export async function enterMusic() {
  if (isMuted()) return
  const t = tracks.title
  if (t && !t.paused && !t.ended) { startBgm(); return }
  if (!bgmEnabled()) return // 음악을 꺼 둔 사람에게는 틀지 않음
  const ok = await playTitle()
  if (!ok) { startBgm(); return }
  const a = tracks.title
  const onEnd = () => { a.removeEventListener('ended', onEnd); if (bgmEnabled()) startBgm() }
  a.addEventListener('ended', onEnd)
}

// 타이틀 → 배경 음악으로 부드럽게 넘어감
export function startBgm() {
  stop('title', 1500)
  if (isMuted() || !bgmEnabled()) return Promise.resolve(false)
  return start('bgm')
}

// 음악 끄기 / 켜기 (기억해 둠)
export function setBgm(on) {
  store.set('bgm', !!on)
  if (on) startBgm()
  else { stop('title', 600); stop('bgm', 600) }
  emit()
}

// 더포 목소리가 나오는 동안: 「쉴 만한 물가로」를 목소리 아래에 잔잔히 깔아 줌
// - 음악을 꺼 둔 사람도 낭독 중에는 함께 흐르고, 낭독이 끝나면 다시 꺼짐
// - '소리 모두 끄기'를 켠 사람은 목소리만
export function duckMusic(on) {
  ducked = !!on
  if (on) {
    stop('title', 600)
    if (isMuted()) return
    const b = tracks.bgm
    if (b && !b.paused) fade('bgm', DUCK, 500)
    else start('bgm')
  } else {
    const b = tracks.bgm
    if (!b || b.paused) return
    if (bgmEnabled() && !isMuted()) fade('bgm', VOL.bgm, 1500)
    else stop('bgm', 1500)
  }
}

export function stopAll(ms = 400) { stop('title', ms); stop('bgm', ms) }

// 로고 화면을 건너뛴 경우(같은 방문 중 새로고침 등): 첫 터치 때 배경 음악 시작
export function startBgmOnFirstTouch() {
  const go = () => {
    window.removeEventListener('pointerdown', go, true)
    window.removeEventListener('keydown', go, true)
    startBgm()
  }
  window.addEventListener('pointerdown', go, true)
  window.addEventListener('keydown', go, true)
}
