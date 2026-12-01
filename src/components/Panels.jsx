import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { avatarById } from '../data/avatars.js'
import { ROOMS } from '../data/rooms.js'
import { backend } from '../lib/backend.js'
import { AvatarPicker, PROMISES } from './Onboarding.jsx'
import { checkNickname, CHAT_MAX, NICK_MAX } from '../lib/validate.js'
import { bgmEnabled, setBgm } from '../lib/titleMusic.js'

// 아래에서 올라오는 시트 (포커스를 안으로 옮기고, 닫으면 돌려놓음)
export function Sheet({ title, onClose, children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.focus()
    const on = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', on)
    return () => { window.removeEventListener('keydown', on); prev?.focus?.() }
  }, [onClose])
  return (
    <>
      <motion.div className="sheet-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={onClose} />
      <motion.section
        ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`sheet ${className}`}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 320 }}
      >
        <header className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="닫기">✕</button>
        </header>
        <div className="sheet-body">{children}</div>
      </motion.section>
    </>
  )
}

const time = (iso) => { try { return new Date(iso).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) } catch { return '' } }

// ================= 소통 =================
export function ChatSheet({ messages, peers, me, onClose, onSelectPeer, socialOn, solo, onTogether }) {
  const listRef = useRef(null)
  useEffect(() => { listRef.current?.scrollTo(0, listRef.current.scrollHeight) }, [messages.length])
  const people = Object.entries(peers)
  return (
    <Sheet title="소통" onClose={onClose} className="chat-sheet">
      {solo ? (
        <div className="empty">
          <p>지금은 혼자 머무르는 중이에요.</p>
          <p className="small muted">다른 사람의 위치나 대화를 받지 않아요.</p>
          <button className="btn primary" onClick={onTogether}>함께 머무르기로 바꾸기</button>
        </div>
      ) : (
        <>
          <div className="people" aria-label="지금 이 공간에 있는 사람">
            <span className="people-me"><img src={avatarById(me.avatar).src} alt="" />나</span>
            {people.map(([id, p]) => (
              <button key={id} className="people-chip" onClick={() => onSelectPeer({ id, ...p })} aria-label={`${p.nickname} 메뉴`}>
                <img src={avatarById(p.avatar).src} alt="" />{p.nickname}
              </button>
            ))}
            {!people.length && <span className="small muted">지금은 조용한 안방이에요. 천천히 둘러보세요.</span>}
          </div>
          <div className="chat-list" ref={listRef} aria-live="polite" aria-relevant="additions">
            {!socialOn && <p className="empty small">지금은 대화 기능이 잠시 쉬고 있어요. 혼자 머무르기와 더포는 그대로 이용할 수 있어요.</p>}
            {socialOn && !messages.length && <p className="empty small muted">아직 대화가 없어요. 따뜻한 인사를 건네보세요.</p>}
            {messages.map((m) => {
              const mine = m.author_id === backend.userId
              return (
                <div key={m.id} className={`chat-row ${mine ? 'mine' : ''} ${m.failed ? 'failed' : ''}`}>
                  {!mine && <img className="chat-av" src={avatarById(m.author_avatar).src} alt="" />}
                  <div>
                    {!mine && (
                      <button className="chat-name" onClick={() => onSelectPeer({ id: m.author_id, nickname: m.author_nickname, avatar: m.author_avatar, messageId: m.id, body: m.body })}>
                        {m.author_nickname}
                      </button>
                    )}
                    <p className="chat-body">{m.body}</p>
                    <span className="chat-time">{m.failed ? '보내지 못했어요' : m.pending ? '보내는 중…' : time(m.created_at)}</span>
                  </div>
                </div>
              )
            })}
          </div>
          <p className="small muted center">이름을 누르면 차단하거나 신고할 수 있어요.</p>
        </>
      )}
    </Sheet>
  )
}

// 채팅 입력줄 (화면 아래 고정)
export function ChatInput({ onSend, disabled, placeholder }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async () => {
    if (!text.trim() || busy) return
    setBusy(true)
    const ok = await onSend(text)
    if (ok) setText('')
    setBusy(false)
  }
  return (
    <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send() }}>
      <label className="sr-only" htmlFor="chat">메시지</label>
      <input
        id="chat" value={text} maxLength={CHAT_MAX} disabled={disabled} autoComplete="off" enterKeyHint="send"
        placeholder={placeholder} onChange={(e) => setText(e.target.value)}
      />
      {text.length > CHAT_MAX - 20 && <span className="count">{text.length}/{CHAT_MAX}</span>}
      <button className="btn primary small" disabled={disabled || !text.trim() || busy}>전송</button>
    </form>
  )
}

// ================= 다른 사람 메뉴 =================
const CATEGORIES = [
  ['harassment', '괴롭힘'], ['abuse', '부적절한 표현'], ['privacy', '개인정보'],
  ['spam', '스팸'], ['coercion', '신앙 강요'], ['other', '기타'],
]
export function PeerMenu({ peer, onClose, onWave, onBlock, toast, walk }) {
  const [mode, setMode] = useState('menu')
  const [cat, setCat] = useState(null)
  const [detail, setDetail] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try {
      await backend.report({ targetId: peer.id, messageId: peer.messageId, category: cat, detail })
      toast('신고를 접수했어요. 운영자가 확인할게요. 신고한 사실은 상대에게 알리지 않아요.')
      onClose()
    } catch (e) { toast(e.message) }
    setBusy(false)
  }
  return (
    <Sheet title={peer.nickname} onClose={onClose}>
      {mode === 'menu' && (
        <div className="peer-menu">
          <img className="peer-big" src={avatarById(peer.avatar).src} alt="" />
          {peer.body && <blockquote className="quote">“{peer.body}”</blockquote>}
          <div className="stack">
            {walk && <button className={`btn ${walk.disabled ? '' : 'primary'}`} disabled={walk.disabled} onClick={() => { walk.onClick(); onClose() }}>{walk.label}</button>}
            {onWave && <button className="btn" onClick={() => { onWave(); onClose() }}>👋 손 흔들기</button>}
            <button className="btn" onClick={() => setMode('block')}>🙈 차단하기</button>
            <button className="btn ghost danger" onClick={() => setMode('report')}>🚩 신고하기</button>
          </div>
          <p className="small muted">닉네임 말고는 어떤 개인정보도 보이지 않아요.</p>
        </div>
      )}
      {mode === 'block' && (
        <div>
          <p>차단하면 <b>{peer.nickname}</b>님의 아바타와 메시지, 감정 표현이 내 화면에서 보이지 않아요. 상대에게 알림은 가지 않아요.</p>
          <p className="small muted">함께 쓰는 공간이라, 차단해도 상대 화면에서 내가 완전히 사라지는 것은 아니에요. 나의 별 › 차단 목록에서 언제든 풀 수 있어요.</p>
          <div className="row2">
            <button className="btn ghost" onClick={() => setMode('menu')}>취소</button>
            <button className="btn primary" disabled={busy} onClick={async () => { setBusy(true); await onBlock(peer); setBusy(false); onClose() }}>차단</button>
          </div>
        </div>
      )}
      {mode === 'report' && (
        <div>
          <p>어떤 일이 있었나요?</p>
          <div className="chips">
            {CATEGORIES.map(([k, l]) => <button key={k} className={`btn small ${cat === k ? 'sel' : ''}`} aria-pressed={cat === k} onClick={() => setCat(k)}>{l}</button>)}
          </div>
          <textarea rows={3} maxLength={300} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="(선택) 조금 더 알려 주세요" />
          <p className="small muted">운영자가 확인할 수 있는 시간에 검토해요. 24시간 바로 답하지 못할 수 있어요. 위급한 상황이라면 112·119 등 긴급 기관에 먼저 연락해 주세요.</p>
          <div className="row2">
            <button className="btn ghost" onClick={() => setMode('menu')}>취소</button>
            <button className="btn primary" disabled={!cat || busy} onClick={submit}>신고 보내기</button>
          </div>
        </div>
      )}
    </Sheet>
  )
}

// ================= 나의 별 =================
export function MePage({ profile, settings, setSettings, onSaveProfile, blocks, onUnblock, onDelete, solo, onToggleSolo, isAdmin, go, toast }) {
  const [nickname, setNickname] = useState(profile.nickname)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [busy, setBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [bgm, setBgmState] = useState(bgmEnabled)
  const dirty = nickname !== profile.nickname || avatar !== profile.avatar
  const save = async () => {
    const c = checkNickname(nickname)
    if (!c.ok) return toast(c.error)
    setBusy(true)
    try { await onSaveProfile({ nickname: c.value, avatar }); toast('저장했어요') } catch (e) { toast(e.message) }
    setBusy(false)
  }
  const Toggle = ({ k, label, desc }) => (
    <label className="toggle">
      <span><b>{label}</b>{desc && <small>{desc}</small>}</span>
      <input type="checkbox" role="switch" checked={!!settings[k]} onChange={(e) => setSettings({ ...settings, [k]: e.target.checked })} />
    </label>
  )
  return (
    <div className="page me-page">
      <div className="page-body">
        <h1 className="page-title">⭐ 나의 별</h1>

        <section className="card">
          <h2>이름과 아바타</h2>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <input value={nickname} maxLength={NICK_MAX + 4} onChange={(e) => setNickname(e.target.value)} aria-label="이름" />
          <button className="btn primary wide" disabled={!dirty || busy} onClick={save}>저장</button>
        </section>

        <section className="card">
          <h2>머무르는 방식</h2>
          <label className="toggle">
            <span><b>혼자 머무르기</b><small>다른 사람과 연결하지 않고 조용히 머물러요</small></span>
            <input type="checkbox" role="switch" checked={solo} onChange={onToggleSolo} />
          </label>
          <label className="toggle">
            <span><b>배경 음악</b><small>「쉴 만한 물가로」, 「예수 사랑하심은」이 번갈아 잔잔히 흘러요</small></span>
            <input type="checkbox" role="switch" checked={bgm} disabled={settings.muted} onChange={(e) => { setBgm(e.target.checked); setBgmState(e.target.checked) }} />
          </label>
          <Toggle k="muted" label="소리 모두 끄기" desc="배경 음악과 효과음 모두" />
          <Toggle k="reduceMotion" label="움직임 줄이기" desc="흔들림·튀는 효과를 줄여요" />
        </section>

        <section className="card">
          <h2>차단 목록</h2>
          {!blocks.length && <p className="small muted">차단한 사람이 없어요.</p>}
          {blocks.map((b) => (
            <div key={b.id} className="block-row">
              <span>{b.nickname || '이웃'}</span>
              <button className="btn small" onClick={() => onUnblock(b.id)}>차단 풀기</button>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>우리의 약속</h2>
          <ul className="promises">{PROMISES.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>

        <section className="card">
          <h2>개인정보</h2>
          <p className="small">별사이는 이메일·전화번호·실명·신앙 여부를 묻지 않아요. 저장되는 것은 익명 고유번호, 이름, 아바타, 보낸 메시지(짧은 기간), 차단·신고 기록이에요. 더포를 읽었는지는 이 기기에만 남고 서버에 보내지 않아요.</p>
          <p className="small muted">익명 입장은 이 브라우저에 저장돼요. 브라우저 정보를 지우면 같은 사람으로 돌아오기 어려울 수 있어요.</p>
          {backend.mode === 'live' && <p className="tiny muted">내 고유번호: <code>{backend.userId}</code></p>}
          {!confirmDel ? (
            <button className="btn ghost danger" onClick={() => setConfirmDel(true)}>내 정보 지우기</button>
          ) : (
            <div className="danger-box">
              <p>이름·아바타·차단 목록·내가 보낸 메시지를 지워요. 신고 처리 중인 기록은 운영 검토를 위해 정해진 기간 동안 익명으로 남을 수 있어요.</p>
              <div className="row2">
                <button className="btn ghost" onClick={() => setConfirmDel(false)}>취소</button>
                <button className="btn primary" onClick={onDelete}>정말 지울게요</button>
              </div>
            </div>
          )}
        </section>

        {isAdmin && <button className="btn wide" onClick={() => go('/admin')}>🛡️ 운영자: 신고 관리</button>}
        <p className="fine center">별사이 — 별과 별 사이, 마음과 마음 사이.{backend.mode === 'local' ? ' · 연습 모드' : ''}</p>
      </div>
    </div>
  )
}

// ================= 운영자 =================
export function AdminPage({ isAdmin, go, toast }) {
  const [status, setStatus] = useState('open')
  const [list, setList] = useState(null)
  const [err, setErr] = useState('')
  const load = async () => {
    setErr('')
    try { setList(await backend.adminReports(status)) } catch (e) { setErr(e.message); setList([]) }
  }
  useEffect(() => { if (isAdmin) load() }, [status, isAdmin]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!isAdmin) {
    return <div className="page center-page"><p>운영자만 볼 수 있는 화면이에요.</p><button className="btn" onClick={() => go('/')}>돌아가기</button></div>
  }
  const act = async (id, action) => {
    const reason = window.prompt('조치 이유를 적어 주세요 (기록에 남아요)') || ''
    try { await backend.adminAct(id, action, reason); toast('처리했어요'); load() } catch (e) { toast(e.message) }
  }
  return (
    <div className="page me-page">
      <div className="page-body">
        <h1 className="page-title">🛡️ 신고 관리</h1>
        <div className="chips">
          {[['open', '대기'], ['resolved', '처리됨']].map(([k, l]) => <button key={k} className={`btn small ${status === k ? 'sel' : ''}`} onClick={() => setStatus(k)}>{l}</button>)}
          <button className="btn small ghost" onClick={load}>새로고침</button>
        </div>
        {err && <p className="error">{err}</p>}
        {list === null && <p className="muted">불러오는 중…</p>}
        {list?.length === 0 && <p className="muted">신고가 없어요.</p>}
        {list?.map((r) => (
          <section key={r.id} className="card">
            <p className="small muted">{new Date(r.created_at).toLocaleString('ko-KR')} · {r.category}</p>
            <p><b>{r.reported_nickname || '(알 수 없음)'}</b> <small className="muted">{r.reported_id}</small></p>
            {r.message_body && <blockquote className="quote">“{r.message_body}”</blockquote>}
            {r.detail && <p className="small">신고 내용: {r.detail}</p>}
            {r.status === 'open' ? (
              <div className="chips">
                {r.message_id && <button className="btn small" onClick={() => act(r.id, 'hide_message')}>메시지 숨기기</button>}
                <button className="btn small" onClick={() => act(r.id, 'restrict_24h')}>채팅 24시간 제한</button>
                <button className="btn small" onClick={() => act(r.id, 'restrict_7d')}>채팅 7일 제한</button>
                <button className="btn small ghost" onClick={() => act(r.id, 'dismiss')}>조치 없음</button>
              </div>
            ) : <p className="small muted">처리: {r.resolution || '-'}</p>}
          </section>
        ))}
      </div>
    </div>
  )
}

// ================= 공간 이동 =================
export function RoomPicker({ current, onPick, onClose, where }) {
  return (
    <Sheet title="어디로 갈까요?" onClose={onClose}>
      {where && <p className="small muted" style={{ marginBottom: 8 }}>{where}</p>}
      <div className="room-cards">
        {ROOMS.map((r) => (
          <button key={r.id} className={`room-card ${r.id === current ? 'here' : ''}`} disabled={r.id === current} onClick={() => { onPick(r.id); onClose() }}>
            <img src={r.src} alt="" />
            <span><b>{r.name}</b><small>{r.id === current ? '📍 지금 여기 · ' : ''}{r.desc}</small></span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}
