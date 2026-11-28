// 입력 검증 — 화면에서도 쓰고, 같은 규칙을 서버(supabase/setup.sql)에서도 다시 검사해요.
export const NICK_MIN = 2
export const NICK_MAX = 12
export const CHAT_MAX = 120

// 아주 기본적인 금지어 (서버 목록과 맞춰 주세요). TODO(owner): 운영 정책에 맞게 보완
export const BANNED = ['운영자', '관리자', 'admin', '시발', '씨발', '병신', '좆', '섹스']

// 눈에 안 보이는 글자, 줄바꿈 등 정리
const INVISIBLE = new RegExp('[\\u0000-\\u001f\\u007f\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u206f\\ufeff]', 'g')
const clean = (s) => String(s ?? '').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim()

export function checkNickname(raw) {
  const v = clean(raw)
  const len = [...v].length
  if (len < NICK_MIN) return { ok: false, value: v, error: `이름은 ${NICK_MIN}자 이상이에요` }
  if (len > NICK_MAX) return { ok: false, value: v, error: `이름은 ${NICK_MAX}자까지예요` }
  if (/[<>{}\\/@#]/.test(v)) return { ok: false, value: v, error: '이름에 쓸 수 없는 기호가 있어요' }
  const low = v.toLowerCase().replace(/\s/g, '')
  if (BANNED.some((w) => low.includes(w))) return { ok: false, value: v, error: '다른 이름을 써 주세요' }
  return { ok: true, value: v }
}

// 별채 이름 (서버 byeolchae_clean_name 과 같은 규칙)
export function checkRoomName(raw) {
  const v = clean(raw)
  const len = [...v].length
  if (len < 2 || len > 20) return { ok: false, value: v, error: '별채 이름은 2~20자로 정해 주세요' }
  if (/[<>{}\\/@#]/.test(v)) return { ok: false, value: v, error: '이름에 쓸 수 없는 기호가 있어요' }
  const low = v.toLowerCase().replace(/\s/g, '')
  if (BANNED.some((w) => low.includes(w))) return { ok: false, value: v, error: '다른 이름을 써 주세요' }
  return { ok: true, value: v }
}

export function checkChat(raw) {
  const v = clean(raw)
  if (!v) return { ok: false, value: v, error: '' }
  if ([...v].length > CHAT_MAX) return { ok: false, value: v, error: `${CHAT_MAX}자까지 보낼 수 있어요` }
  return { ok: true, value: v }
}

const isNum = (n) => typeof n === 'number' && Number.isFinite(n)
// 다른 사람에게서 받은 위치가 말이 되는지
export const validPos = (p) => !!p && isNum(p.x) && isNum(p.y) && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1
