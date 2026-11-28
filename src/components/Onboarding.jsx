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

// step: intro → profile (약속 확인 없이 바로)
export default function Onboarding({ initial, onDone, onBrowseFour, invited }) {
  const [step, setStep] = useState('intro')
  const [mode, setMode] = useState('together')
  const [nickname, setNickname] = useState(initial?.nickname || '')
  const [avatar, setAvatar] = useState(() => initial?.avatar || AVATARS[Math.floor(Math.random() * AVATARS.length)].id)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const finish = async () => {
    const c = checkNickname(nickname)
    if (!c.ok) return setError(c.error)
    if (!avatar) return setError('캐릭터를 하나 골라 주세요')
    setBusy(true); setError('')
    try { await onDone({ nickname: c.value, avatar, mode }) }
    catch (e) { setError(e.message) }
    setBusy(false)
  }

  return (
    <div className="onboard">
      <img className="onboard-bg" src="rooms/anbang.webp" alt="따뜻한 안방. 식탁 위에 더포 책이 놓여 있어요" />
      <AnimatePresence mode="wait">
        {step === 'intro' && (
          <motion.div key="intro" className="onboard-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <h1 className="logo"><img src="brand/logo.webp" alt="별사이 BYEOLSAI" /></h1>
            <p className="tagline">별과 별 사이, 마음과 마음 사이.</p>
            <p className="muted">잠시 머물러도 좋은 작은 집이에요. 누구나 들어와 쉬고, 인사하고, 식탁 위 이야기책을 펼쳐 볼 수 있어요.</p>
            {invited && <p className="invite-banner">💌 별채에 초대받았어요! 캐릭터와 이름만 정하면 바로 들어가요.</p>}
            <div className="stack">
              <button className="btn primary big" onClick={() => { setMode('together'); setStep('profile') }}>{invited ? '초대받은 별채로 들어가기' : '함께 시작하기'}</button>
              <div className="row2">
                <button className="btn" onClick={() => { setMode('solo'); setStep('profile') }}>혼자 머무르기</button>
                <button className="btn" onClick={onBrowseFour}>📖 더포 둘러보기</button>
              </div>
              {!invited && <button className="btn ghost bc-entry" onClick={() => { setMode('byeolchae'); setStep('profile') }}>🏡 별채 — 아는 사람끼리만 모이기</button>}
            </div>
          </motion.div>
        )}

        {step === 'profile' && (
          <motion.div key="profile" className="onboard-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <h2>마음에 드는 캐릭터</h2>
            <p className="small muted">아무거나 골라도 괜찮아요. 나중에 언제든 바꿀 수 있어요.</p>
            <div className="preview">
              {avatar ? <motion.img key={avatar} src={avatarById(avatar).src} alt={`${avatarById(avatar).name} 미리보기`} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} />
                : <span className="muted small">아래에서 골라 주세요</span>}
              {nickname && avatar && <span className="preview-name">{nickname}</span>}
            </div>
            <AvatarPicker value={avatar} onChange={setAvatar} />
            <label className="sr-only" htmlFor="nick">이름</label>
            <input
              id="nick" value={nickname} maxLength={NICK_MAX + 4} autoComplete="off"
              placeholder="이름 또는 별명 (2~12자)"
              onChange={(e) => { setNickname(e.target.value); setError('') }}
              onKeyDown={(e) => e.key === 'Enter' && finish()}
            />
            <p className="small muted">별명이어도 괜찮아요. 다른 사람과 같아도 돼요.</p>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="row2">
              <button className="btn ghost" onClick={() => setStep('intro')}>‹ 뒤로</button>
              <button className="btn primary" disabled={busy} onClick={finish}>{busy ? '준비 중…' : mode === 'byeolchae' ? '다음: 별채 만들기·들어가기' : '안방으로 들어가기'}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
