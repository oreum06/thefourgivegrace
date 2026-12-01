import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Scene from './components/Scene.jsx'
import Onboarding from './components/Onboarding.jsx'
import Splash from './components/Splash.jsx'
import ByeolchaeSheet from './components/Byeolchae.jsx'
import { bgmEnabled, isPlaying, onMusicChange, setBgm, startBgmOnFirstTouch, stopAll } from './lib/titleMusic.js'
import { BookViewer, StoryPage, TheFourList } from './components/TheFour.jsx'
import { AdminPage, ChatInput, ChatSheet, MePage, PeerMenu, RoomPicker, Sheet } from './components/Panels.jsx'
import { CONFIG } from './config.js'
import { roomById, walkable } from './data/rooms.js'
import { AVATAR_IDS, DOG_IMAGES, avatarById, dogPose, isDog } from './data/avatars.js'
import { backend } from './lib/backend.js'
import { joinRoom } from './lib/realtime.js'
import { store } from './lib/store.js'
import { playSfx, setMuted } from './lib/sfx.js'

// ---------- 주소(#/...) ----------
function useRoute() {
  const read = () => (location.hash.replace(/^#/, '') || '/').split('?')[0]
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => setPath(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = useCallback((p) => { if (read() !== p) location.hash = p }, [])
  return [path, go]
}

// 감정 표현과 물건 반응
const EMOTES = {
  wave: { text: '안녕하세요 👋', emoji: '👋', hop: true },
  heart: { text: '💗', emoji: '💗' },
  smile: { text: '😊', emoji: '✨', hop: true },
  tea: { text: '차 한잔 하실래요? ☕', emoji: '☕' },
  water: { text: '꽃아 무럭무럭 🌱', emoji: '🌸' },
  fire: { text: '따뜻하다… 🔥', emoji: '✨' },
  rest: { text: '잠깐 쉬어 가요 🌿', emoji: '🍃' },
  flower: { text: '꽃 한 송이 드릴게요 🌼', emoji: '🌼', hop: true },
  letswalk: { text: '산책하자! 🐾', emoji: '🐾', hop: true }, // 삽살개 전용
  letswalk3: { text: '산책! 산책! 산책하자!! 🐾🐾🐾', emoji: '🐾', hop: true }, // 30초 안에 세 번째 '산책하자'
}
const CAT = [
  { text: '냐옹~ 💤', sound: 'cat-meow' },
  { text: '고롱고롱…', sound: 'cat-purr' },
  { text: '냥! 🐾', sound: 'cat-nyang' },
]
// 산책 목줄 길이 (그림 높이 기준 거리). 이 안에서는 강아지 마음대로, 넘어가면 주인 쪽으로 당겨져요
const LEASH = 0.34
// center에서 len보다 멀면 원 둘레(또는 그 안쪽 ratio)로 끌어옴
function withinLeash(r, center, p, len, ratio = 1) {
  const k = r.w / r.h
  const vx = (p.x - center.x) * k, vy = p.y - center.y
  const d = Math.hypot(vx, vy)
  if (d <= len) return { p, pulled: false }
  const t = (len * ratio) / d
  return { p: walkable(r, { x: center.x + (vx * t) / k, y: center.y + vy * t }), pulled: true }
}
// 삽살개 소리 (같은 공간의 모두에게 들려요, '소리 모두 끄기'면 조용)
const DOG_SOUNDS = { letswalk: 'dog-letswalk', letswalk3: 'dog-letswalk3', wave: 'dog-wave' }
const BUBBLE_MS = 20000 // 말풍선은 20초 머물러요
const BUBBLE_LINES = 4 // 한 사람 말풍선에 최대 4줄 (새 말은 아래에 추가)

export default function App() {
  const [path, go] = useRoute()
  const [profile, setProfile] = useState(() => {
    const p = store.get('profile')
    return p && AVATAR_IDS.includes(p.avatar) && p.nickname ? p : null
  })
  const [settings, setSettingsState] = useState(() => store.get('settings') || {
    muted: false,
    reduceMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
  })
  const setSettings = (s) => { setSettingsState(s); store.set('settings', s); setMuted(s.muted); if (s.muted) stopAll(); else if (bgmEnabled()) setBgm(true) }
  useEffect(() => { setMuted(settings.muted) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [toast, setToast] = useState(null)
  const showToast = useCallback((text) => {
    const id = Math.random()
    setToast({ id, text })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3400)
  }, [])

  const enter = async (p) => {
    await backend.init()
    const saved = await backend.saveProfile(p)
    const next = { ...saved }
    store.set('profile', next)
    store.set('solo', p.mode === 'solo')
    setProfile(next)
    go(p.mode === 'byeolchae' && !store.get('invite') ? '/byeolchae' : '/')
  }

  const isFour = path.startsWith('/the-four')
  const guest = !profile

  // 처음 들어갈 때 로고 + 노래 (한 번 방문에 한 번)
  const [splash, setSplash] = useState(() => { try { return !sessionStorage.getItem('byeolsai:splashed') } catch { return true } })
  // 로고 화면이 없을 때(같은 방문 중 새로고침): 첫 터치에 배경 음악
  useEffect(() => { if (!splash) startBgmOnFirstTouch() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const endSplash = () => { try { sessionStorage.setItem('byeolsai:splashed', '1') } catch { /* noop */ } setSplash(false) }
  const overlay = (
    <>
      <AnimatePresence>{splash && <Splash key="splash" onDone={endSplash} reduceMotion={settings.reduceMotion} />}</AnimatePresence>
      {!splash && <MusicChip top={guest} />}
    </>
  )

  // 별채 초대 링크 (#/b/코드): 기억해 두었다가 들어오면 바로 그 별채로
  const inviteCode = path.startsWith('/b/') ? decodeURIComponent(path.slice(3)) : null
  useEffect(() => {
    if (!inviteCode) return
    store.set('invite', inviteCode)
    if (!guest) go('/')
  }, [inviteCode, guest, go])

  // 손님(아직 입장 전): 더포만 자유롭게
  if (guest && !isFour) {
    return <>{overlay}<Onboarding initial={store.get('profile')} invited={!!(inviteCode || store.get('invite'))} onDone={enter} onBrowseFour={() => go('/the-four')} /></>
  }

  return (
    <World
      path={path} go={go} profile={profile} setProfile={setProfile}
      settings={settings} setSettings={setSettings} toast={showToast} guest={guest}
    >
      <AnimatePresence>
        {toast && (
          <motion.div key={toast.id} className="toast" role="status" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
      {overlay}
    </World>
  )
}

// 노래가 흐르는 동안 작게 보이는 "음악 끄기"
// 배경 음악 켜기/끄기 (선택은 기억해 둠)
function MusicChip({ top }) {
  const [on, setOn] = useState(isPlaying)
  const [, force] = useState(0)
  useEffect(() => onMusicChange((v) => { setOn(v); force((n) => n + 1) }), [])
  if (on) {
    return (
      <button className={`music-chip ${top ? 'top' : ''}`} onClick={() => setBgm(false)} aria-label="배경 음악 끄기">
        <span className="eq" aria-hidden><i /><i /><i /></span>음악 끄기
      </button>
    )
  }
  if (bgmEnabled()) return null // 첫 터치를 기다리는 중
  return (
    <button className={`music-chip off ${top ? 'top' : ''}`} onClick={() => setBgm(true)} aria-label="배경 음악 켜기">
      ♪ 음악 켜기
    </button>
  )
}

function World({ path, go, profile, setProfile, settings, setSettings, toast, guest, children }) {
  const [roomId, setRoomId] = useState(() => store.get('room') || 'anbang')
  const room = roomById(roomId)
  // 들어올 때 모두 한 자리에 겹치지 않게 시작 위치를 조금씩 흩어 놓음
  const spawn = (r) => walkable(r, { x: r.start.x + (Math.random() - 0.5) * 0.3, y: r.start.y + (Math.random() - 0.5) * 0.08 })
  const [pos, setPos] = useState(() => spawn(room))
  const [solo, setSolo] = useState(() => store.get('solo', false))
  // 지금 있는 곳: null = 모두의 집, 아니면 별채 { id, name, code, isOwner }
  const [space, setSpaceState] = useState(() => store.get('space'))
  const roomKey = space ? `b:${space.id}:${roomId}` : roomId
  const [picker, setPicker] = useState(false)
  const [status, setStatus] = useState('idle') // connecting | live | reconnecting | full | error
  const [peers, setPeers] = useState({})
  const [bubbles, setBubbles] = useState({}) // id -> [{ key, text }]
  const [emoteBubbles, setEmoteBubbles] = useState({}) // id -> { key, text }
  const [hops, setHops] = useState({})
  const [effects, setEffects] = useState([])
  const [objBubble, setObjBubble] = useState(null)
  const [messages, setMessages] = useState([])
  const [blocks, setBlocks] = useState([])
  const [peerMenu, setPeerMenu] = useState(null)
  const [viewer, setViewer] = useState(null) // 'table' 이면 식탁에서 연 책
  const [me, setMe] = useState({ isAdmin: false, chatRestrictedUntil: null })
  const [ready, setReady] = useState(false)
  const net = useRef(null)
  const lastEmote = useRef(0)
  const posRef = useRef(pos)
  const roomRef = useRef(roomId)
  const peersRef = useRef(peers)
  const profileRef = useRef(profile)
  useEffect(() => { profileRef.current = profile })
  useEffect(() => { posRef.current = pos; roomRef.current = roomId; peersRef.current = peers })

  const blockedIds = useMemo(() => new Set(blocks.map((b) => b.id)), [blocks])
  const blockedRef = useRef(blockedIds)
  useEffect(() => { blockedRef.current = blockedIds }, [blockedIds])

  // ---------- 처음 준비 ----------
  useEffect(() => {
    if (guest) return
    let alive = true
    ;(async () => {
      try {
        await backend.init()
        const [b, st] = await Promise.all([backend.listBlocks().catch(() => []), backend.myStatus()])
        if (!alive) return
        setBlocks(b); setMe(st)
        // 지난번에 있던 별채가 아직 열려 있는지 확인
        const sp = store.get('space')
        if (sp) {
          try { const info = await backend.enterByeolchae(sp.id); if (alive) { setSpaceState(info); store.set('space', info) } }
          catch (e) { if (alive) { setSpaceState(null); store.set('space', null); toast(e.message + ' 모두의 집으로 왔어요.') } }
        }
      } catch (e) {
        toast(e.message + ' 혼자 머무르기로 열게요.')
        setSolo(true)
      }
      if (alive) setReady(true)
    })()
    return () => { alive = false }
  }, [guest, toast])

  // 초대 링크(#/b/코드)로 왔으면 그 별채로 — 처음 들어올 때도, 이미 안에 있을 때도
  useEffect(() => {
    if (!ready || guest) return
    const inv = store.get('invite')
    if (!inv) return
    store.set('invite', null)
    backend.joinByeolchae(inv)
      .then((info) => { if (walkRef.current) endWalk(true); setSpaceState(info); store.set('space', info); setSolo(false); store.set('solo', false); setBubbles({}); setMessages([]); toast(`💌 ${info.name} 별채에 들어왔어요!`) })
      .catch((e) => toast(e.message))
  }, [ready, guest, path]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- 작은 도우미 ----------
  // 채팅: 같은 사람이 더 말하면 아래에 한 줄씩 쌓이고, 줄마다 20초 뒤 사라짐
  const say = useCallback((id, text) => {
    const key = Math.random()
    setBubbles((b) => ({ ...b, [id]: [...(b[id] || []), { key, text }].slice(-BUBBLE_LINES) }))
    setTimeout(() => setBubbles((b) => {
      const rest = (b[id] || []).filter((l) => l.key !== key)
      return { ...b, [id]: rest.length ? rest : undefined }
    }), BUBBLE_MS)
  }, [])
  // 감정 표현: 채팅과 따로, 짧게
  const sayEmote = useCallback((id, text, kind) => {
    const key = Math.random()
    setEmoteBubbles((b) => ({ ...b, [id]: { key, text, kind } }))
    setTimeout(() => setEmoteBubbles((b) => (b[id]?.key === key ? { ...b, [id]: undefined } : b)), 3000)
  }, [])
  const burst = useCallback((id, emoji) => {
    const p = id === backend.userId ? posRef.current : peersRef.current[id]
    if (!p) return
    const r = roomById(roomRef.current)
    const items = Array.from({ length: 3 }, (_, i) => ({ id: Math.random(), r: Math.random(), emoji, x: p.x + (i - 1) * 0.02, y: p.y - r.charH * 0.8 }))
    setEffects((e) => [...e.slice(-18), ...items])
    setTimeout(() => setEffects((e) => e.filter((f) => !items.includes(f))), 2000)
  }, [])
  const showEmote = useCallback((id, kind) => {
    const e = EMOTES[kind]
    if (!e || blockedRef.current.has(id)) return
    sayEmote(id, e.text, kind)
    burst(id, e.emoji)
    const who = id === backend.userId ? profileRef.current?.avatar : peersRef.current[id]?.avatar
    if (isDog(who) && DOG_SOUNDS[kind]) playSfx(DOG_SOUNDS[kind], 0.75)
    if (e.hop) setHops((h) => ({ ...h, [id]: Date.now() }))
  }, [sayEmote, burst])
  const letsWalkTimes = useRef([])
  const emote = useCallback((kind) => {
    const now = Date.now()
    if (now - lastEmote.current < CONFIG.emoteCooldownMs) return
    lastEmote.current = now
    // '산책하자'를 30초 안에 세 번 누르면 더 신난 소리
    if (kind === 'letswalk') {
      letsWalkTimes.current = [...letsWalkTimes.current.filter((t) => now - t < 30000), now]
      if (letsWalkTimes.current.length >= 3) { kind = 'letswalk3'; letsWalkTimes.current = [] }
    }
    showEmote(backend.userId, kind)
    net.current?.emit(kind)
  }, [showEmote])

  // ---------- 산책 (사람 ↔ 삽살개) ----------
  // walk: { role: 'human' | 'dog', with: 상대 id, nickname }
  const iAmDog = isDog(profile?.avatar)
  const [walk, setWalkState] = useState(null)
  const [walkAsk, setWalkAsk] = useState(null) // 강아지가 받은 신청 { from, nickname }
  const [walkPending, setWalkPending] = useState(null) // 사람이 보낸 신청 { to, nickname }
  const walkRef = useRef(walk)
  const walkPendingRef = useRef(walkPending)
  useEffect(() => { walkRef.current = walk; walkPendingRef.current = walkPending })
  const setWalk = useCallback((w) => { walkRef.current = w; setWalkState(w); net.current?.setWalk(w?.with || null) }, [])
  const nickOf = (id) => peersRef.current[id]?.nickname || '이웃'

  const requestWalk = (peer) => {
    if (walkRef.current) return toast('지금은 산책 중이에요.')
    net.current?.walk({ type: 'request', to: peer.id })
    const pend = { to: peer.id, nickname: peer.nickname, at: Date.now() }
    setWalkPending(pend)
    setTimeout(() => setWalkPending((p) => {
      if (p?.at !== pend.at) return p
      toast(`${peer.nickname}님이 지금은 대답이 없어요. 나중에 다시 신청해 보세요.`)
      return null
    }), 30000)
  }
  const answerWalk = (yes) => {
    const ask = walkAsk
    setWalkAsk(null)
    if (!ask) return
    net.current?.walk({ type: yes ? 'accept' : 'decline', to: ask.from })
    if (yes) { setWalk({ role: 'dog', with: ask.from, nickname: ask.nickname }); toast(`🐾 산책 시작! ${ask.nickname}님을 따라가요`) }
  }
  const endWalk = (quiet) => {
    const w = walkRef.current
    if (!w) return
    net.current?.walk({ type: 'end', to: w.with })
    setWalk(null)
    if (!quiet) toast('산책을 마쳤어요. 즐거웠어요! 🐾')
  }
  // 상대에게서 온 산책 소식
  const onWalkEvent = useRef(null)
  onWalkEvent.current = ({ from, type, room: toRoom }) => {
    if (blockedRef.current.has(from)) return
    const w = walkRef.current
    if (type === 'request') {
      if (!iAmDog || w || walkAsk || solo) { net.current?.walk({ type: 'decline', to: from }); return }
      setWalkAsk({ from, nickname: nickOf(from), at: Date.now() })
    } else if (type === 'accept' && walkPendingRef.current?.to === from) {
      setWalkPending(null)
      setWalk({ role: 'human', with: from, nickname: nickOf(from) })
      toast(`🦮 ${nickOf(from)}와(과) 산책을 시작해요! 천천히 걸어 보세요`)
    } else if (type === 'decline' && walkPendingRef.current?.to === from) {
      setWalkPending(null)
      toast(`${nickOf(from)}님은 지금은 쉬고 싶대요. 다음에 또 가요!`)
    } else if (type === 'end' && !w) {
      setWalkAsk((ask) => (ask?.from === from ? null : ask)) // 신청을 취소했어요
    } else if (type === 'end' && w?.with === from) {
      setWalk(null)
      toast(`${w.nickname}님이 산책을 마쳤어요. 즐거웠어요! 🐾`)
    } else if (type === 'room' && w?.with === from && w.role === 'dog' && toRoom) {
      changeRoomRef.current?.(toRoom) // 사람이 다른 공간으로 가면 강아지도 따라가요
    }
  }
  // 받은 신청은 30초 지나면 정중히 넘김
  useEffect(() => {
    if (!walkAsk) return
    const t = setTimeout(() => { net.current?.walk({ type: 'decline', to: walkAsk.from }); setWalkAsk(null) }, 30000)
    return () => clearTimeout(t)
  }, [walkAsk])

  // ---------- 공간 입장 / 퇴장 ----------
  const together = ready && !solo && !guest
  useEffect(() => {
    if (!together) { setPeers({}); setStatus(solo ? 'solo' : 'idle'); return }
    let alive = true
    let conn = null
    ;(async () => {
      conn = await joinRoom({
        room: roomKey,
        me: { nickname: profile.nickname, avatar: profile.avatar, ...posRef.current, w: walkRef.current?.with },
        onPeers: (list) => alive && setPeers(list),
        onEvent: ({ from, kind }) => alive && showEmote(from, kind),
        onWalk: (e) => alive && onWalkEvent.current?.(e),
        onStatus: (s) => {
          if (!alive) return
          setStatus(s)
          if (s === 'full') { toast('이 공간이 가득 찼어요. 잠시 혼자 머무를게요.'); setSolo(true) }
        },
      })
      if (!alive) conn.leave()
      else net.current = conn
    })().catch(() => { if (alive) { setStatus('error') } })
    const bye = () => conn?.leave()
    window.addEventListener('pagehide', bye)
    return () => { alive = false; window.removeEventListener('pagehide', bye); conn?.leave(); net.current = null; setPeers({}) }
  }, [together, roomKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { net.current?.updateProfile({ nickname: profile?.nickname, avatar: profile?.avatar }) }, [profile])

  // ---------- 대화 ----------
  useEffect(() => {
    if (!together || !CONFIG.socialEnabled) { setMessages([]); return }
    let alive = true
    let unsub = null
    backend.recentMessages(roomKey).then((list) => alive && setMessages(list)).catch(() => {})
    backend.subscribeMessages(roomKey, (m) => {
      if (!alive) return
      setMessages((list) => {
        if (list.some((x) => x.id === m.id)) return list
        const i = m.client_request_id ? list.findIndex((x) => x.id === m.client_request_id) : -1
        if (i >= 0) { const c = [...list]; c[i] = m; return c }
        return [...list, m].slice(-CONFIG.recentMessages)
      })
      if (m.author_id !== backend.userId && !blockedRef.current.has(m.author_id)) say(m.author_id, m.body)
    }).then((u) => { if (alive) unsub = u; else u() })
    return () => { alive = false; unsub?.() }
  }, [together, roomKey, say])

  const restricted = me.chatRestrictedUntil && new Date(me.chatRestrictedUntil) > new Date()
  const send = async (text) => {
    const requestId = crypto.randomUUID()
    const temp = { id: requestId, author_id: backend.userId, author_nickname: profile.nickname, author_avatar: profile.avatar, body: text.trim(), pending: true, created_at: new Date().toISOString() }
    setMessages((l) => [...l, temp])
    try {
      const m = await backend.sendMessage(roomKey, text, requestId)
      setMessages((l) => {
        const without = l.filter((x) => x.id !== requestId)
        return without.some((x) => x.id === m.id) ? without : [...without, m].slice(-CONFIG.recentMessages)
      })
      say(backend.userId, m.body)
      return true
    } catch (e) {
      setMessages((l) => l.filter((x) => x.id !== requestId))
      toast(e.message)
      if (e.code === 'CHAT_RESTRICTED') backend.myStatus().then(setMe)
      return false
    }
  }

  // ---------- 움직이기 ----------
  const moveTo = useCallback((p) => {
    setPos(p)
    net.current?.move(p)
  }, [])
  // 내가 직접 움직일 때: 산책 중인 강아지는 사람을 따라가요
  const lastLeashTip = useRef(0)
  const userMove = useCallback((p) => {
    const w = walkRef.current
    const owner = w?.role === 'dog' ? peersRef.current[w.with] : null
    if (owner) {
      // 줄 길이 안에서는 마음대로, 더 가려고 하면 줄 끝에서 멈춤
      const { p: q, pulled } = withinLeash(roomById(roomRef.current), owner, p, LEASH)
      if (pulled && Date.now() - lastLeashTip.current > 3500) { lastLeashTip.current = Date.now(); toast(`줄이 팽팽해요! 🐾 ${w.nickname}님 근처에서 놀아요`) }
      moveTo(q)
      return
    }
    moveTo(p)
  }, [moveTo, toast])

  // 강아지: 주인이 줄 길이보다 멀어지면 주인 쪽으로 당겨짐 (줄 안에서는 그대로) — 내 위치는 내가 정해서 알림
  const partner = walk ? peers[walk.with] : null
  useEffect(() => {
    if (walk?.role !== 'dog' || !partner) return
    const { p, pulled } = withinLeash(roomById(roomRef.current), partner, posRef.current, LEASH, 0.8)
    if (pulled) moveTo(p)
  }, [walk?.role, partner?.x, partner?.y]) // eslint-disable-line react-hooks/exhaustive-deps

  // 상대가 12초 넘게 안 보이면 (연결 끊김·나감) 산책 끝
  const partnerHere = !!partner
  useEffect(() => {
    if (!walk || partnerHere) return
    const t = setTimeout(() => { if (walkRef.current) { setWalk(null); toast('산책 친구와 연결이 끊겨서 산책을 마쳤어요.') } }, 12000)
    return () => clearTimeout(t)
  }, [walk, partnerHere, setWalk, toast])
  // 혼자 머무르기로 바꾸면 산책 끝
  useEffect(() => { if (solo && walkRef.current) endWalk(true) }, [solo]) // eslint-disable-line react-hooks/exhaustive-deps
  // 삽살개 자세 그림 미리 불러오기
  const dogAround = iAmDog || Object.values(peers).some((p) => isDog(p.avatar))
  useEffect(() => { if (dogAround) DOG_IMAGES.forEach((src) => { new Image().src = src }) }, [dogAround])

  // 키보드: 방향키 / WASD (입력창에 있을 때는 무시)
  useEffect(() => {
    if (guest) return
    const keys = new Set()
    const map = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }
    const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable
    let iv = null
    const tick = () => {
      let dx = 0, dy = 0
      keys.forEach((k) => { dx += map[k][0]; dy += map[k][1] })
      const len = Math.hypot(dx, dy)
      if (!len) return
      const r = roomById(roomRef.current)
      const step = 0.34 * 0.11 // 그림 높이 기준
      const p = posRef.current
      userMove(walkable(r, { x: p.x + (dx / len) * step * (r.h / r.w), y: p.y + (dy / len) * step }))
    }
    const down = (e) => {
      if (!map[e.code] || typing() || document.querySelector('[role="dialog"]')) return
      e.preventDefault()
      keys.add(e.code)
      if (!iv) { tick(); iv = setInterval(tick, 110) }
    }
    const up = (e) => { keys.delete(e.code); if (!keys.size) { clearInterval(iv); iv = null } }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); clearInterval(iv) }
  }, [guest, userMove])

  const changeRoomRef = useRef(null)
  const changeRoom = (id) => {
    const w = walkRef.current
    // 사람이 다른 공간으로 가면 산책 중인 강아지에게 알려서 함께 가요
    if (w?.role === 'human') net.current?.walk({ type: 'room', to: w.with, room: id })
    const r = roomById(id)
    store.set('room', id)
    setRoomId(id)
    setPos(spawn(r))
    setBubbles({})
  }
  changeRoomRef.current = changeRoom

  // 별채 ↔ 모두의 집 오가기 (산책은 끝나요: 서로 다른 세상이라서)
  const enterSpace = (info, sameSpace) => {
    if (!sameSpace && walkRef.current) endWalk(true)
    setSpaceState(info); store.set('space', info)
    if (!sameSpace) { setSolo(false); store.set('solo', false); setBubbles({}); setMessages([]) }
  }
  const exitSpace = () => {
    if (walkRef.current) endWalk(true)
    setSpaceState(null); store.set('space', null); setBubbles({}); setMessages([])
  }
  const tryChangeRoom = (id) => {
    if (walkRef.current?.role === 'dog') return toast(`산책 중에는 ${walkRef.current.nickname}님을 따라가요.`)
    changeRoom(id)
  }

  const onSpot = (s) => {
    const leashedDog = walkRef.current?.role === 'dog'
    userMove(walkable(room, s.stand))
    if (s.action === 'the-four') { setViewer('table'); return }
    if (s.action.startsWith('go:')) { if (leashedDog) tryChangeRoom(); else setTimeout(() => changeRoom(s.action.slice(3)), 450); return }
    if (s.action === 'stream') {
      playSfx('stream', 0.7)
      const id = Math.random()
      setObjBubble({ id, text: '졸졸졸… 🐟', x: (s.x0 + s.x1) / 2, y: s.y0 })
      setTimeout(() => setObjBubble((b) => (b?.id === id ? null : b)), 2200)
      return
    }
    if (s.action === 'cat') {
      const c = CAT[Math.floor(Math.random() * CAT.length)]
      playSfx(c.sound)
      const id = Math.random()
      setObjBubble({ id, text: c.text, x: (s.x0 + s.x1) / 2, y: s.y0 })
      setTimeout(() => setObjBubble((b) => (b?.id === id ? null : b)), 2200)
      return
    }
    if (s.action === 'fire') playSfx('fire', 0.7) // 장작 타는 소리 (누른 사람에게)
    if (EMOTES[s.action]) setTimeout(() => emote(s.action), 500)
  }

  const onBlock = async (peer) => {
    try {
      await backend.block(peer)
      if (walkRef.current?.with === peer.id) endWalk(true)
      setBlocks((b) => [{ id: peer.id, nickname: peer.nickname }, ...b.filter((x) => x.id !== peer.id)])
      toast('이 사용자의 아바타와 메시지, 감정 표현을 숨겼어요.')
    } catch (e) { toast(e.message) }
  }
  const onUnblock = async (id) => {
    try { await backend.unblock(id); setBlocks((b) => b.filter((x) => x.id !== id)) } catch (e) { toast(e.message) }
  }

  // ---------- 화면에 그릴 사람들 ----------
  const avatarsRaw = guest ? [] : [
    { id: backend.userId || 'me', isMe: true, ...pos, w: walk?.with || null, avatar: profile.avatar, nickname: profile.nickname, lines: bubbles[backend.userId], emote: emoteBubbles[backend.userId], hopAt: hops[backend.userId] },
    ...Object.entries(peers)
      .filter(([id]) => !blockedIds.has(id))
      .map(([id, p]) => ({ id, ...p, lines: bubbles[id], emote: emoteBubbles[id], hopAt: hops[id] })),
  ]
  // 목줄: 사람과 강아지가 서로를 산책 상대로 가리킬 때만 (한쪽이 꾸며 낼 수 없게)
  const byId = Object.fromEntries(avatarsRaw.map((a) => [a.id, a]))
  const leashKey = avatarsRaw
    .filter((h) => !isDog(h.avatar) && h.w && byId[h.w] && isDog(byId[h.w].avatar) && byId[h.w].w === h.id)
    .map((h) => h.id + '>' + h.w).join(',')
  const leashes = useMemo(() => (leashKey ? leashKey.split(',').map((k) => { const [human, dog] = k.split('>'); return { human, dog } }) : []), [leashKey])
  const leashedDogs = new Set(leashes.map((l) => l.dog))
  const avatars = avatarsRaw.map((a) => (leashedDogs.has(a.id) ? { ...a, leashed: true } : a))
  const visibleMessages = messages.filter((m) => !blockedIds.has(m.author_id))
  const visiblePeers = Object.fromEntries(Object.entries(peers).filter(([id]) => !blockedIds.has(id)))
  const count = Object.keys(visiblePeers).length + 1

  const tab = path === '/' || path === '/chat' ? 'home' : path.startsWith('/the-four') ? 'four' : path.startsWith('/me') || path === '/admin' ? 'me' : 'home'
  const statusChip = solo ? { cls: 'solo', text: '혼자 머무르는 중' }
    : status === 'live' ? { cls: 'live', text: `함께 ${count}명${backend.mode === 'local' ? ' · 연습 모드' : ''}` }
      : status === 'reconnecting' || status === 'error' ? { cls: 'warn', text: '연결이 잠시 끊겼어요' }
        : { cls: '', text: '연결 중…' }

  const fourSub = path.replace('/the-four', '').replace(/^\//, '')
  const closeViewer = () => { if (viewer === 'table') setViewer(null); else go('/the-four') }
  const viewerOpen = viewer === 'table' || fourSub === 'book'

  return (
    <div className={`app ${settings.reduceMotion ? 'reduce' : ''}`}>
      {!guest && (
        <div className="world" aria-hidden={tab !== 'home'}>
          <Scene
            room={room} avatars={avatars} myPos={pos} onMove={userMove} onSpot={onSpot} leashes={leashes} leashLen={LEASH}
            onSelectPeer={(p) => setPeerMenu(p)} effects={effects} objBubble={objBubble}
            reduceMotion={settings.reduceMotion} bottomGap={150}
          />

          <header className="hud">
            <div className="hud-left">
              <span className="brand">{space ? <>🏡 <span className="bc-brand">{space.name}</span></> : '✧ 별사이'} <small>· {room.name}</small></span>
            </div>
            <div className="hud-right">
              <span className={`status ${statusChip.cls}`}>{statusChip.cls === 'live' && <i />}{statusChip.text}</span>
              {statusChip.cls === 'warn' && <button className="btn small" onClick={() => { setSolo(true); store.set('solo', true) }}>혼자 머무르기</button>}
              <button className="btn small" onClick={() => go('/byeolchae')} aria-label={space ? `${space.name} 별채 메뉴` : '별채'}>🏡 {space ? '초대·별채' : '별채'}</button>
              <button className="btn small" onClick={() => (walkRef.current?.role === 'dog' ? tryChangeRoom() : setPicker(true))}>🧭 이동</button>
            </div>
          </header>

          <div className="controls">
            <div className="emotes" role="group" aria-label="감정 표현">
              {walk && (
                <div className="walk-pill" role="status">
                  <span>{walk.role === 'dog' ? `🐾 ${walk.nickname}님과 산책 중` : `🦮 ${walk.nickname}와(과) 산책 중`}</span>
                  <button className="btn small" onClick={() => endWalk()}>산책 그만하기</button>
                </div>
              )}
              {!walk && walkPending && (
                <div className="walk-pill pending" role="status">
                  <span>🦮 {walkPending.nickname}님의 대답을 기다리는 중…</span>
                  <button className="btn small ghost" onClick={() => { net.current?.walk({ type: 'end', to: walkPending.to }); setWalkPending(null) }}>취소</button>
                </div>
              )}
              {!walk && !walkPending && Object.keys(visiblePeers).length === 0 && !solo && status === 'live' && (
                <p className="quiet-note">{space ? `지금은 ${space.name} 별채에 나 혼자예요. 초대 링크를 보내 보세요 💌` : `지금은 조용한 ${room.name}이에요. 천천히 둘러보세요.`}</p>
              )}
              <button className="emote-btn" onClick={() => emote('wave')} aria-label="손 흔들기">👋<span>인사</span></button>
              <button className="emote-btn" onClick={() => emote('heart')} aria-label="하트">💗<span>하트</span></button>
              <button className="emote-btn" onClick={() => emote('smile')} aria-label="미소">😊<span>미소</span></button>
              {iAmDog && <button className="emote-btn" onClick={() => emote('letswalk')} aria-label="산책하자">🐾<span>산책하자</span></button>}
            </div>
            {!solo && CONFIG.socialEnabled ? (
              <ChatInput
                onSend={send}
                disabled={status !== 'live' || restricted}
                placeholder={restricted ? '지금은 메시지를 보낼 수 없는 상태예요' : status === 'live' ? '따뜻한 인사를 건네보세요…' : '연결되면 대화할 수 있어요'}
              />
            ) : (
              <div className="chat-input solo-note">
                {solo ? <><span>혼자 조용히 머무는 중</span><button className="btn small" onClick={() => { setSolo(false); store.set('solo', false) }}>함께 머무르기</button></>
                  : <span>지금은 대화 기능이 잠시 쉬고 있어요</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 더포 / 나의 별 페이지는 월드 위에 */}
      <AnimatePresence mode="wait">
        {tab === 'four' && fourSub !== 'book' && (
          <motion.main key={'four' + fourSub} className="overlay-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {fourSub === '' ? <TheFourList go={go} toast={toast} /> : <StoryPage slug={fourSub} go={go} toast={toast} />}
          </motion.main>
        )}
        {tab === 'me' && !guest && (
          <motion.main key={path} className="overlay-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {path === '/admin' ? <AdminPage isAdmin={me.isAdmin} go={go} toast={toast} /> : (
              <MePage
                profile={profile} settings={settings} setSettings={setSettings} blocks={blocks} toast={toast}
                onUnblock={onUnblock} solo={solo} isAdmin={me.isAdmin} go={go}
                onToggleSolo={() => { const n = !solo; setSolo(n); store.set('solo', n) }}
                onSaveProfile={async (p) => {
                  const saved = await backend.saveProfile(p)
                  const next = { ...profile, ...saved }
                  store.set('profile', next); setProfile(next)
                }}
                onDelete={async () => {
                  try { await backend.deleteMyData(); location.hash = '/'; location.reload() } catch (e) { toast(e.message) }
                }}
              />
            )}
          </motion.main>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewerOpen && <BookViewer key="viewer" onClose={closeViewer} reduceMotion={settings.reduceMotion} toast={toast} />}
      </AnimatePresence>

      <AnimatePresence>
        {path === '/byeolchae' && !guest && (
          <ByeolchaeSheet
            key="bc" space={space} profile={profile} toast={toast}
            onEnter={enterSpace} onExit={exitSpace} onClose={() => go('/')}
          />
        )}
        {picker && !guest && (
          <RoomPicker key="picker" current={roomId} onPick={tryChangeRoom} onClose={() => setPicker(false)}
            where={space ? `🏡 ${space.name} 별채 안에서 움직여요` : '모두의 집'} />
        )}
        {path === '/chat' && !guest && (
          <ChatSheet
            messages={visibleMessages} peers={visiblePeers} me={profile} solo={solo}
            socialOn={CONFIG.socialEnabled} onClose={() => go('/')}
            onSelectPeer={(p) => setPeerMenu(p)}
            onTogether={() => { setSolo(false); store.set('solo', false) }}
          />
        )}
        {walkAsk && (
          <Sheet key="walkask" title="산책 신청 🦮" onClose={() => answerWalk(false)}>
            <div className="walk-ask">
              <div className="pair" aria-hidden>
                <img src={avatarById(peers[walkAsk.from]?.avatar).src} alt="" />
                <span className="rope">〰️</span>
                <img className="dog" src={dogPose(profile.avatar, 'bow', true)} alt="" />
              </div>
              <p><b>{walkAsk.nickname}</b>님이 함께 산책하자고 해요!</p>
              <p className="small muted">같이 가면 목줄을 하고 {walkAsk.nickname}님을 따라다녀요. 언제든 '산책 그만하기'를 누를 수 있어요.</p>
              <div className="row2">
                <button className="btn" onClick={() => answerWalk(false)}>다음에요</button>
                <button className="btn primary" onClick={() => answerWalk(true)}>같이 갈래요 🐾</button>
              </div>
            </div>
          </Sheet>
        )}
        {peerMenu && (
          <PeerMenu key="peer" peer={peerMenu} toast={toast} onClose={() => setPeerMenu(null)} onBlock={onBlock}
            walk={tab === 'home' && !solo && !iAmDog && isDog(peerMenu.avatar) && visiblePeers[peerMenu.id] ? (
              walk?.with === peerMenu.id ? { label: '산책 그만하기', onClick: () => endWalk() }
                : walk ? { label: '지금은 다른 친구와 산책 중이에요', disabled: true }
                  : walkPending?.to === peerMenu.id ? { label: '대답을 기다리는 중…', disabled: true }
                    : visiblePeers[peerMenu.id].w ? { label: '지금은 다른 친구와 산책 중이에요', disabled: true }
                      : { label: '🦮 산책 신청하기', onClick: () => requestWalk(peerMenu) }
            ) : null}
            onWave={tab === 'home' && !solo ? () => emote('wave') : null} />
        )}
      </AnimatePresence>

      <nav className="tabbar" aria-label="메뉴">
        <button className={tab === 'home' && path !== '/chat' ? 'on' : ''} onClick={() => { setViewer(null); go('/') }}><span aria-hidden>🏠</span>집</button>
        <button className={path === '/chat' ? 'on' : ''} onClick={() => { setViewer(null); go(guest ? '/' : '/chat') }}><span aria-hidden>💬</span>소통</button>
        <button className={tab === 'four' ? 'on' : ''} onClick={() => { setViewer(null); go('/the-four') }}><span aria-hidden>📖</span>더포</button>
        <button className={tab === 'me' ? 'on' : ''} onClick={() => { setViewer(null); go(guest ? '/' : '/me') }}><span aria-hidden>⭐</span>나의 별</button>
      </nav>
      {children}
    </div>
  )
}
