// 서버와 이야기하는 곳
// - live: Supabase (익명 로그인 + DB + 서버 검증 함수)
// - local: 연습 모드 (Supabase 설정 없음) — 이 기기 안에서만, 다른 탭끼리
import { CONFIG } from '../config.js'
import { store } from './store.js'
import { checkChat, checkNickname, checkRoomName } from './validate.js'

export const hasSupabase = () => !!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey)

let clientPromise = null
export function getClient() {
  if (!hasSupabase()) return Promise.resolve(null)
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'byeolsai-auth' },
      }),
    )
  }
  return clientPromise
}

// 서버 오류 코드를 사람이 읽을 말로
const ERRORS = {
  RATE_LIMITED: '잠시 뒤 다시 메시지를 보낼 수 있어요.',
  DUPLICATE: '같은 말을 연달아 보낼 수 없어요.',
  CHAT_RESTRICTED: '지금은 메시지를 보낼 수 없는 상태예요.',
  INVALID_INPUT: '보낼 수 없는 내용이에요.',
  INVALID_NICKNAME: '다른 이름을 써 주세요.',
  UNAUTHENTICATED: '연결이 끊겼어요. 새로고침해 주세요.',
  FORBIDDEN: '권한이 없어요.',
  SOCIAL_OFF: '지금은 소통 기능이 잠시 쉬고 있어요.',
  NOT_FOUND: '그런 별채를 찾지 못했어요. 코드를 다시 확인해 주세요.',
  INVALID_NAME: '별채 이름은 2~20자로, 다른 이름을 써 주세요.',
  BYEOLCHAE_LIMIT: '별채는 한 사람이 5개까지 만들 수 있어요.',
}
export class AppError extends Error {
  constructor(code, msg) { super(msg || ERRORS[code] || '문제가 생겼어요. 잠시 뒤 다시 해 주세요.'); this.code = code }
}
const fromPg = (error) => {
  const m = String(error?.message || '')
  const code = Object.keys(ERRORS).find((k) => m.includes(k))
  return new AppError(code || 'NETWORK_ERROR', code ? undefined : '연결이 원활하지 않아요. 잠시 뒤 다시 해 주세요.')
}

// ---------- 연습 모드 저장소 ----------
// 연습 모드에서는 탭마다 다른 사람 (같은 기기에서 둘이 해 볼 수 있게)
const localId = () => {
  try {
    let id = sessionStorage.getItem('byeolsai:tab-id')
    if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('byeolsai:tab-id', id) }
    return id
  } catch { return crypto.randomUUID() }
}
const localBus = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('byeolsai-chat') : null
const localListeners = new Set()
localBus?.addEventListener('message', ({ data }) => { if (data?.t === 'msg') localListeners.forEach((f) => f(data.m)) })
const localSent = []
// 연습 모드 별채 (이 브라우저 안에서만)
const localBc = () => store.get('local-bc', {})
const saveLocalBc = (v) => store.set('local-bc', v)
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newLocalCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_ABC[b % 32]).join('')
const bcInfo = (b, uid) => ({ id: b.id, name: b.name, code: b.code, isOwner: b.owner === uid })
const fromJson = (j) => ({ id: j.id, name: j.name, code: j.code, isOwner: !!j.is_owner })

// ---------- 공개 API ----------
export const backend = {
  mode: hasSupabase() ? 'live' : 'local',
  userId: null,

  // 익명 세션 준비 (같은 브라우저면 다시 들어와도 같은 사람)
  async init() {
    if (this.mode === 'local') { this.userId = localId(); return this.userId }
    const sb = await getClient()
    let { data: { session } } = await sb.auth.getSession()
    if (!session) {
      const { data, error } = await sb.auth.signInAnonymously()
      if (error) throw new AppError('UNAUTHENTICATED', '입장 준비에 실패했어요. (Supabase에서 익명 로그인을 켜 주세요)')
      session = data.session
    }
    this.userId = session.user.id
    return this.userId
  },

  async saveProfile({ nickname, avatar }) {
    const c = checkNickname(nickname)
    if (!c.ok) throw new AppError('INVALID_NICKNAME', c.error)
    if (this.mode === 'local') return { nickname: c.value, avatar }
    const sb = await getClient()
    const { data, error } = await sb.rpc('upsert_profile', { p_nickname: c.value, p_avatar: avatar })
    if (error) throw fromPg(error)
    return { nickname: data.nickname, avatar: data.avatar_id }
  },

  async recentMessages(room) {
    if (this.mode === 'local') return localSent.filter((m) => m.room === room).slice(-CONFIG.recentMessages)
    const sb = await getClient()
    const { data, error } = await sb.from('messages')
      .select('id, room, author_id, author_nickname, author_avatar, body, created_at')
      .eq('room', room).order('created_at', { ascending: false }).limit(CONFIG.recentMessages)
    if (error) throw fromPg(error)
    return data.reverse()
  },

  async sendMessage(room, body, requestId) {
    if (!CONFIG.socialEnabled) throw new AppError('SOCIAL_OFF')
    const c = checkChat(body)
    if (!c.ok) throw new AppError('INVALID_INPUT', c.error || undefined)
    if (this.mode === 'local') {
      const p = store.get('profile') || {}
      const m = { id: requestId, room, author_id: this.userId, author_nickname: p.nickname, author_avatar: p.avatar, body: c.value, created_at: new Date().toISOString() }
      localSent.push(m)
      localBus?.postMessage({ t: 'msg', m })
      return m
    }
    const sb = await getClient()
    const { data, error } = await sb.rpc('send_message', { p_room: room, p_body: c.value, p_request_id: requestId })
    if (error) throw fromPg(error)
    return data
  },

  // 새 메시지 실시간 수신 (서버가 확정한 것만 — 보낸 사람 이름을 꾸밀 수 없음)
  async subscribeMessages(room, onMessage) {
    if (this.mode === 'local') {
      const f = (m) => { if (m.room === room) { localSent.push(m); onMessage(m) } }
      localListeners.add(f)
      return () => localListeners.delete(f)
    }
    const sb = await getClient()
    const ch = sb.channel('messages:' + room)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room=eq.${room}` }, ({ new: m }) => onMessage(m))
      .subscribe()
    return () => sb.removeChannel(ch)
  },

  async listBlocks() {
    if (this.mode === 'local') return store.get('blocks', [])
    const sb = await getClient()
    const { data, error } = await sb.from('blocks').select('blocked_id, blocked_nickname, created_at').order('created_at', { ascending: false })
    if (error) throw fromPg(error)
    return data.map((b) => ({ id: b.blocked_id, nickname: b.blocked_nickname }))
  },

  async block(target) {
    if (this.mode === 'local') {
      const list = store.get('blocks', []).filter((b) => b.id !== target.id)
      store.set('blocks', [{ id: target.id, nickname: target.nickname }, ...list])
      return
    }
    const sb = await getClient()
    const { error } = await sb.from('blocks').upsert({ blocker_id: this.userId, blocked_id: target.id, blocked_nickname: target.nickname })
    if (error) throw fromPg(error)
  },

  async unblock(id) {
    if (this.mode === 'local') { store.set('blocks', store.get('blocks', []).filter((b) => b.id !== id)); return }
    const sb = await getClient()
    const { error } = await sb.from('blocks').delete().eq('blocker_id', this.userId).eq('blocked_id', id)
    if (error) throw fromPg(error)
  },

  async report({ targetId, messageId, category, detail }) {
    if (this.mode === 'local') throw new AppError('LOCAL', '연습 모드에서는 신고가 접수되지 않아요. (차단은 바로 돼요)')
    const sb = await getClient()
    const { error } = await sb.rpc('submit_report', {
      p_target: targetId, p_message: messageId || null, p_category: category, p_detail: (detail || '').slice(0, 300),
    })
    if (error) throw fromPg(error)
  },

  async myStatus() {
    if (this.mode === 'local') return { isAdmin: false, chatRestrictedUntil: null }
    const sb = await getClient()
    const { data, error } = await sb.rpc('my_status')
    if (error) return { isAdmin: false, chatRestrictedUntil: null }
    return { isAdmin: !!data?.is_admin, chatRestrictedUntil: data?.chat_restricted_until || null }
  },

  async deleteMyData() {
    if (this.mode === 'live') {
      const sb = await getClient()
      const { error } = await sb.rpc('delete_my_data', { p_confirm: '삭제합니다' })
      if (error) throw fromPg(error)
      try { localStorage.removeItem('byeolsai-auth') } catch { /* noop */ } // 계정은 서버에서 이미 지워졌으니 이 기기의 로그인 정보만 정리
    }
    store.clearAll()
  },

  // ---------- 별채 ----------
  async createByeolchae(name) {
    const c = checkRoomName(name)
    if (!c.ok) throw new AppError('INVALID_NAME', c.error)
    if (this.mode === 'local') {
      const all = localBc()
      const b = { id: crypto.randomUUID(), name: c.value, code: newLocalCode(), owner: this.userId }
      saveLocalBc({ ...all, [b.id]: b })
      return bcInfo(b, this.userId)
    }
    const sb = await getClient()
    const { data, error } = await sb.rpc('create_byeolchae', { p_name: c.value })
    if (error) throw fromPg(error)
    return fromJson(data)
  },
  async joinByeolchae(code) {
    const v = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-6)
    if (v.length !== 6) throw new AppError('NOT_FOUND', '코드는 6자리예요. 다시 확인해 주세요.')
    if (this.mode === 'local') {
      const b = Object.values(localBc()).find((x) => x.code === v && !x.closed)
      if (!b) throw new AppError('NOT_FOUND')
      return bcInfo(b, this.userId)
    }
    const sb = await getClient()
    const { data, error } = await sb.rpc('join_byeolchae', { p_code: v })
    if (error) throw fromPg(error)
    if (data?.error === 'RATE_LIMITED') throw new AppError('RATE_LIMITED', '여러 번 틀렸어요. 10분 뒤에 다시 해 주세요.')
    if (data?.error) throw new AppError('NOT_FOUND')
    return fromJson(data)
  },
  async enterByeolchae(id) {
    if (this.mode === 'local') {
      const b = localBc()[id]
      if (!b || b.closed) throw new AppError('NOT_FOUND', '이 별채는 닫혔거나 더 이상 들어갈 수 없어요.')
      return bcInfo(b, this.userId)
    }
    const sb = await getClient()
    const { data, error } = await sb.rpc('enter_byeolchae', { p_id: id })
    if (error) throw fromPg(error).code === 'NOT_FOUND' ? new AppError('NOT_FOUND', '이 별채는 닫혔거나 더 이상 들어갈 수 없어요.') : fromPg(error)
    return fromJson(data)
  },
  async myByeolchae() {
    if (this.mode === 'local') return Object.values(localBc()).filter((b) => !b.closed && !b.left).map((b) => bcInfo(b, this.userId))
    const sb = await getClient()
    const { data, error } = await sb.rpc('my_byeolchae')
    if (error) throw fromPg(error)
    return (data || []).map(fromJson)
  },
  async leaveByeolchae(id) {
    if (this.mode === 'local') { const all = localBc(); if (all[id]) { all[id].left = true; saveLocalBc(all) } return }
    const sb = await getClient()
    const { error } = await sb.rpc('leave_byeolchae', { p_id: id })
    if (error) throw fromPg(error)
  },
  async renameByeolchae(id, name) {
    const c = checkRoomName(name)
    if (!c.ok) throw new AppError('INVALID_NAME', c.error)
    if (this.mode === 'local') { const all = localBc(); all[id].name = c.value; saveLocalBc(all); return bcInfo(all[id], this.userId) }
    const sb = await getClient()
    const { data, error } = await sb.rpc('rename_byeolchae', { p_id: id, p_name: c.value })
    if (error) throw fromPg(error)
    return fromJson(data)
  },
  async rotateByeolchaeCode(id) {
    if (this.mode === 'local') { const all = localBc(); all[id].code = newLocalCode(); saveLocalBc(all); return bcInfo(all[id], this.userId) }
    const sb = await getClient()
    const { data, error } = await sb.rpc('rotate_byeolchae_code', { p_id: id })
    if (error) throw fromPg(error)
    return fromJson(data)
  },
  async closeByeolchae(id) {
    if (this.mode === 'local') { const all = localBc(); all[id].closed = true; saveLocalBc(all); return }
    const sb = await getClient()
    const { error } = await sb.rpc('close_byeolchae', { p_id: id })
    if (error) throw fromPg(error)
  },

  // ---------- 운영자 ----------
  async adminReports(status = 'open') {
    const sb = await getClient()
    const { data, error } = await sb.rpc('admin_list_reports', { p_status: status })
    if (error) throw fromPg(error)
    return data || []
  },
  async adminAct(reportId, action, reason) {
    const sb = await getClient()
    const { error } = await sb.rpc('admin_act', { p_report: reportId, p_action: action, p_reason: reason || '' })
    if (error) throw fromPg(error)
  },
}
