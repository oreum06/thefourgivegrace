import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AVATARS, avatarById } from '../data/avatars.js'
import { checkNickname, NICK_MAX } from '../lib/validate.js'

export const PROMISES = [
  '서로를 존중하고, 상대가 대화를 원하지 않으면 그 선택을 존중해 주세요.',
  '욕설, 혐오, 괴롭힘, 성적인 접근, 반복적인 원치 않는 연락은 하지 않아요.',
  '실명, 연락처, 주소 등 개인을 알아볼 수 있는 정보를 공유하지 않아요.',
  '신앙이나 종교적 대화를 강요하지 않아요. 더포 열람이나 기도 여부는 각자의 선택이에요.',
]

export function AvatarPicker({ value, onChange }) {
  return (
    <div className="avatar-grid" role="radiogroup" aria-label="아바타 고르기">
      {AVATARS.map((a) => (
        <button
          key={a.id}
          role="radio"
          aria-checked={value === a.id}
          className={`avatar-card ${value === a.id ? 'sel' : ''}`}
          onClick={() => onChange(a.id)}
        >
          <img src={a.src} alt="" draggable={false} />
          <span>{a.name}</span>
        </button>
      ))}
    </div>
  )
}

// step: intro → guide → profile
export default function Onboarding({ initial, onDone, onBrowseFour }) {
  const [step, setStep] = useState('intro')
  const [mode, setMode] = useState('together')
  const [agreed, setAgreed] = useState(!!initial?.agreed)
  const [nickname, setNickname] = useState(initial?.nickname || '')
  const [avatar, setAvatar] = useState(initial?.avatar || null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const finish = async () => {
    const c = checkNickname(nickname)
    if (!c.ok) return setError(c.error)
    if (!avatar) return setError('함께할 친구를 골라 주세요')
    setBusy(true); setError('')
    try { await onDone({ nickname: c.value, avatar, mode, agreed }) }
    catch (e) { setError(e.message) }
    setBusy(false)
  }

  return (
    <div className="onboard">
      <img className="onboard-bg" src="rooms/anbang.webp" alt="따뜻한 안방. 식탁 위에 더포 책이 놓여 있어요" />
      <AnimatePresence mode="wait">
        {step === 'intro' && (
          <motion.div key="intro" className="onboard-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <p className="logo">✧ 별사이</p>
            <p className="tagline">별과 별 사이, 마음과 마음 사이.</p>
            <p className="muted">잠시 머물러도 좋은 작은 집이에요. 누구나 들어와 쉬고, 인사하고, 식탁 위 이야기책을 펼쳐 볼 수 있어요.</p>
            <div className="stack">
              <button className="btn primary big" onClick={() => { setMode('together'); setStep('guide') }}>함께 시작하기</button>
              <div className="row2">
                <button className="btn" onClick={() => { setMode('solo'); setStep('guide') }}>혼자 머무르기</button>
                <button className="btn" onClick={onBrowseFour}>📖 더포 둘러보기</button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 'guide' && (
          <motion.div key="guide" className="onboard-card left" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <h2>들어오기 전에</h2>
            <p className="notice">별사이는 기독교의 사랑과 복음 이야기를 소개하는 공간이에요. 누구나 자유롭게 머물 수 있어요. 신앙이 있든 없든, 읽든 읽지 않든 똑같이 환영해요.</p>
            <h3>우리의 약속</h3>
            <ul className="promises">{PROMISES.map((p) => <li key={p}>{p}</li>)}</ul>
            <p className="small muted">
              이메일이나 전화번호는 받지 않아요. 이 브라우저에 익명 입장 정보가 저장되며, 브라우저 정보를 지우면 같은 사람으로 돌아오기 어려울 수 있어요.
              대화는 운영을 위해 짧은 기간만 보관해요. 온라인 공간은 전문 상담이나 긴급 도움을 대신할 수 없어요.
            </p>
            {mode === 'together' ? (
              <label className="check">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                <span>약속을 확인했어요. 함께 지킬게요.</span>
              </label>
            ) : (
              <p className="small muted">혼자 머무르기에서는 다른 사람과 연결되지 않아요. 나중에 언제든 함께 머무르기로 바꿀 수 있어요.</p>
            )}
            <div className="row2">
              <button className="btn ghost" onClick={() => setStep('intro')}>‹ 뒤로</button>
              <button className="btn primary" disabled={mode === 'together' && !agreed} onClick={() => setStep('profile')}>다음</button>
            </div>
          </motion.div>
        )}

        {step === 'profile' && (
          <motion.div key="profile" className="onboard-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <h2>나를 닮은 친구</h2>
            <div className="preview">
              {avatar ? <motion.img key={avatar} src={avatarById(avatar).src} alt={`${avatarById(avatar).name} 미리보기`} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} />
                : <span className="muted small">아래에서 골라 주세요</span>}
              {nickname && avatar && <span className="preview-name">{nickname}</span>}
            </div>
            <AvatarPicker value={avatar} onChange={setAvatar} />
            <label className="sr-only" htmlFor="nick">이름</label>
            <input
              id="nick" value={nickname} maxLength={NICK_MAX + 4} autoComplete="off"
              placeholder="불리고 싶은 이름 (2~12자)"
              onChange={(e) => { setNickname(e.target.value); setError('') }}
              onKeyDown={(e) => e.key === 'Enter' && finish()}
            />
            <p className="small muted">실명이 아니어도 괜찮아요. 다른 사람과 같은 이름이어도 돼요.</p>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="row2">
              <button className="btn ghost" onClick={() => setStep('guide')}>‹ 뒤로</button>
              <button className="btn primary" disabled={busy} onClick={finish}>{busy ? '준비 중…' : '안방으로 들어가기'}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
