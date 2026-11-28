// 같은 공간에 있는 사람들과 실시간으로 (위치, 감정 표현)
// - live: Supabase Realtime 비공개 채널 (로그인한 사람만, setup.sql의 정책)
//     Presence: 누가 있는지 (이름·아바타) — 들어올 때 한 번
//     Broadcast: 위치·감정 표현처럼 자주 바뀌는 것
// - local: 같은 기기의 다른 탭끼리 (연습 모드)
import { CONFIG } from '../config.js'
import { backend, getClient } from './backend.js'
import { validPos } from './validate.js'

export const EMOTE_KINDS = ['wave', 'heart', 'smile', 'tea', 'water', 'fire', 'rest', 'flower', 'letswalk', 'letswalk3']
// 산책: 신청 → 승낙/거절, 끝내기, 함께 다른 공간으로
export const WALK_TYPES = ['request', 'accept', 'decline', 'end', 'room']
const okId = (v) => typeof v === 'string' && v.length > 0 && v.length <= 64
const cleanWalk = (p) => (p && WALK_TYPES.includes(p.type) && okId(p.to) ? { type: p.type, room: typeof p.room === 'string' ? p.room.slice(0, 20) : undefined } : null)

export async function joinRoom(opts) {
  return backend.mode === 'live' ? joinLive(opts) : joinLocal(opts)
}

// 받은 상태 정리 (이상한 값은 버림)
// w: 지금 산책 중인 상대 (양쪽이 서로를 가리킬 때만 목줄을 그려요)
const sanitizeState = (s) => (s && validPos(s) ? { x: s.x, y: s.y, w: okId(s.w) ? s.w : null } : null)

async function joinLive({ room, me, onPeers, onEvent, onWalk, onStatus }) {
  const sb = await getClient()
  const id = backend.userId
  let latest = { x: me.x, y: me.y, w: me.w || null }
  let online = {} // id -> { nickname, avatar, at }
  const states = {} // id -> { x, y }
  let ch = null
  let joined = false
  let closed = false
  let decidedFull = false

  const flush = () => {
    const out = {}
    for (const [k, meta] of Object.entries(online)) if (k !== id && states[k]) out[k] = { ...meta, ...states[k] }
    onPeers(out)
  }
  const send = (event, payload) => { if (joined) ch.send({ type: 'broadcast', event, payload: { ...payload, id } }).catch(() => {}) }
  const sendState = () => send('st', { s: latest })

  let retry = null
  const restart = () => {
    if (retry || closed) return
    onStatus('reconnecting')
    retry = setTimeout(async () => {
      retry = null
      const old = ch; ch = null; joined = false
      try { if (old) await sb.removeChannel(old) } catch { /* 이미 닫힘 */ }
      start()
    }, 3000)
  }

  const start = () => {
    const c = sb.channel('room:' + room, { config: { private: true, presence: { key: id }, broadcast: { self: false } } })
    ch = c
    c.on('presence', { event: 'sync' }, () => {
      const next = {}
      for (const [k, metas] of Object.entries(c.presenceState())) {
        const m = metas[metas.length - 1]
        if (m) next[k] = { nickname: String(m.nickname || '').slice(0, 12), avatar: m.avatar, at: m.at || 0 }
      }
      // 정원 초과: 늦게 들어온 사람부터 양보
      if (!decidedFull && next[id]) {
        decidedFull = true
        const order = Object.entries(next).sort((a, b) => a[1].at - b[1].at).map(([k]) => k)
        if (order.indexOf(id) >= CONFIG.roomCapacity) { onStatus('full'); leave(); return }
      }
      const newcomer = Object.keys(next).some((k) => k !== id && !online[k])
      online = next
      flush()
      // 새로 온 사람에게 내 자리 알려 주고, 그 사람 자리도 다시 물어봄
      if (newcomer) setTimeout(() => { sendState(); send('hi', {}) }, 200 + Math.random() * 600)
      // 떠난 사람 정리 (조금 늦게 — 막 들어온 사람의 위치를 지우지 않게)
      setTimeout(() => { for (const k of Object.keys(states)) if (!online[k]) delete states[k] }, 5000)
    })
    c.on('broadcast', { event: 'st' }, ({ payload }) => {
      // 아직 접속 목록에 안 들어온 사람의 위치도 받아 둠 (목록이 조금 늦게 올 수 있어요). 화면에는 목록에 있는 사람만.
      if (!payload || payload.id === id || typeof payload.id !== 'string') return
      if (!online[payload.id] && Object.keys(states).length > CONFIG.roomCapacity * 3) return
      const s = sanitizeState(payload.s)
      if (!s) return
      states[payload.id] = s
      flush()
    })
    c.on('broadcast', { event: 'wk' }, ({ payload }) => {
      if (!payload || payload.id === id || payload.to !== id || !online[payload.id]) return
      const w = cleanWalk(payload)
      if (w) onWalk?.({ from: payload.id, ...w })
    })
    c.on('broadcast', { event: 'ev' }, ({ payload }) => {
      if (!payload || payload.id === id || !online[payload.id]) return
      if (!EMOTE_KINDS.includes(payload.kind)) return
      onEvent({ from: payload.id, kind: payload.kind })
    })
    c.on('broadcast', { event: 'hi' }, ({ payload }) => { if (payload?.id !== id) sendState() })

    c.subscribe(async (status) => {
      if (c !== ch || closed) return
      if (status === 'SUBSCRIBED') {
        joined = true
        await c.track({ nickname: me.nickname, avatar: me.avatar, at: Date.now() }).catch(() => {})
        sendState()
        send('hi', {})
        onStatus('live')
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        joined = false
        restart()
      }
    })
  }

  // 위치 보내기: 최대 초당 10번
  let timer = null
  const move = (s) => {
    latest = { ...latest, x: s.x, y: s.y }
    if (timer) return
    timer = setTimeout(() => { timer = null; sendState() }, 100)
  }
  const heal = () => { if (document.visibilityState === 'visible') { if (joined) sendState(); else restart() } }
  const keep = setInterval(sendState, 15000)
  document.addEventListener('visibilitychange', heal)
  window.addEventListener('online', heal)

  const leave = () => {
    if (closed) return
    closed = true
    clearInterval(keep); clearTimeout(retry); clearTimeout(timer)
    document.removeEventListener('visibilitychange', heal)
    window.removeEventListener('online', heal)
    const c = ch; ch = null; joined = false
    if (c) { c.untrack().catch(() => {}); sb.removeChannel(c).catch(() => {}) }
  }

  onStatus('connecting')
  start()
  return {
    move,
    emit: (kind) => send('ev', { kind }),
    walk: (p) => send('wk', p),
    setWalk: (w) => { latest = { ...latest, w: w || null }; sendState() },
    leave,
    updateProfile: (p) => { me = { ...me, ...p }; if (joined) ch.track({ nickname: me.nickname, avatar: me.avatar, at: online[id]?.at || Date.now() }).catch(() => {}) },
  }
}

function joinLocal({ room, me, onPeers, onEvent, onWalk, onStatus }) {
  const id = backend.userId
  const bc = new BroadcastChannel('byeolsai-room-' + room)
  const peers = {}
  let mine = { nickname: me.nickname, avatar: me.avatar, x: me.x, y: me.y, w: me.w || null }
  const flush = () => {
    const now = Date.now(), out = {}
    for (const [k, v] of Object.entries(peers)) {
      if (now - v.seen > 6000) delete peers[k] // 유령 정리
      else out[k] = { ...v.state, w: okId(v.state.w) ? v.state.w : null }
    }
    onPeers(out)
  }
  bc.onmessage = ({ data }) => {
    if (!data || data.id === id) return
    if (data.t === 'state' || data.t === 'hello') {
      if (!validPos(data.state)) return
      peers[data.id] = { state: data.state, seen: Date.now() }
      if (data.t === 'hello') bc.postMessage({ t: 'state', id, state: mine })
      flush()
    } else if (data.t === 'bye') { delete peers[data.id]; flush() }
    else if (data.t === 'ev' && EMOTE_KINDS.includes(data.kind) && peers[data.id]) onEvent({ from: data.id, kind: data.kind })
    else if (data.t === 'wk' && data.to === id && peers[data.id]) { const w = cleanWalk(data); if (w) onWalk?.({ from: data.id, ...w }) }
  }
  bc.postMessage({ t: 'hello', id, state: mine })
  const iv = setInterval(() => { bc.postMessage({ t: 'state', id, state: mine }); flush() }, 2000)
  const bye = () => bc.postMessage({ t: 'bye', id })
  window.addEventListener('pagehide', bye)
  onStatus('live')
  return {
    move: (s) => { mine = { ...mine, x: s.x, y: s.y }; bc.postMessage({ t: 'state', id, state: mine }) },
    emit: (kind) => bc.postMessage({ t: 'ev', id, kind }),
    walk: (p) => bc.postMessage({ t: 'wk', id, ...p }),
    setWalk: (w) => { mine = { ...mine, w: w || null }; bc.postMessage({ t: 'state', id, state: mine }) },
    leave: () => { bye(); clearInterval(iv); window.removeEventListener('pagehide', bye); bc.close() },
    updateProfile: (p) => { mine = { ...mine, ...p }; bc.postMessage({ t: 'state', id, state: mine }) },
  }
}
