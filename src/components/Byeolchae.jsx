import { useEffect, useState } from 'react'
import { Sheet } from './Panels.jsx'
import { backend } from '../lib/backend.js'
import { shareLink } from './TheFour.jsx'

// 별채: 코드를 아는 사람끼리만 함께하는 집
// space: 지금 들어가 있는 별채 { id, name, code, isOwner } 또는 null(모두의 집)
export default function ByeolchaeSheet({ space, profile, onEnter, onExit, onClose, toast, initialTab }) {
  const [tab, setTab] = useState(initialTab || (space ? 'here' : 'make'))
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [mine, setMine] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState(null) // 'rotate' | 'close' | 'leave'
  const [rename, setRename] = useState(null)

  useEffect(() => {
    if (tab !== 'mine') return
    backend.myByeolchae().then(setMine).catch((e) => { setMine([]); setErr(e.message) })
  }, [tab])

  const run = async (fn) => {
    setBusy(true); setErr('')
    try { await fn() } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  const defaultName = `${profile.nickname}네 별채`.slice(0, 20)
  const invite = (b) => shareLink(`/b/${b.code}`, `${b.name} 별채에 초대해요`, toast)
  const copyCode = async (c) => {
    try { await navigator.clipboard.writeText(c); toast('코드를 복사했어요') } catch { toast(`코드: ${c}`) }
  }

  const tabs = [
    ...(space ? [['here', `🏡 ${space.name}`]] : []),
    ['make', '새 별채'], ['join', '코드로 들어가기'], ['mine', '내 별채'],
  ]

  return (
    <Sheet title="별채 🏡" onClose={onClose} className="bc-sheet">
      <p className="small muted bc-lead">별채는 코드를 아는 사람끼리만 함께하는 작은 집이에요. 안방·꽃마당·산책길이 똑같이 있고, 대화와 산책도 우리끼리만 보여요.</p>
      <div className="chips bc-tabs" role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`btn small ${tab === k ? 'sel' : ''}`} onClick={() => { setTab(k); setErr(''); setConfirm(null) }}>{l}</button>
        ))}
      </div>

      {tab === 'here' && space && (
        <div className="bc-here">
          <p className="bc-name">🏡 {space.name}</p>
          <div className="bc-code" aria-label={`초대 코드 ${space.code}`}>{space.code}</div>
          <div className="row2">
            <button className="btn primary" onClick={() => invite(space)}>💌 초대 링크 보내기</button>
            <button className="btn" onClick={() => copyCode(space.code)}>코드 복사</button>
          </div>
          <p className="small muted center">링크를 받은 사람은 누르기만 하면 바로 들어와요. 코드를 아는 사람은 누구나 들어올 수 있으니 믿는 사람에게만 보내 주세요.</p>

          {space.isOwner && (
            <div className="bc-owner">
              <p className="small"><b>방장 메뉴</b></p>
              {rename === null ? (
                <button className="btn small" onClick={() => setRename(space.name)}>이름 바꾸기</button>
              ) : (
                <div className="bc-rename">
                  <input value={rename} maxLength={24} onChange={(e) => setRename(e.target.value)} aria-label="새 별채 이름" />
                  <button className="btn small primary" disabled={busy} onClick={() => run(async () => { const b = await backend.renameByeolchae(space.id, rename); onEnter(b, true); setRename(null); toast('이름을 바꿨어요') })}>저장</button>
                  <button className="btn small ghost" onClick={() => setRename(null)}>취소</button>
                </div>
              )}
              {confirm === 'rotate' ? (
                <div className="danger-box">
                  <p>새 코드를 만들면 <b>예전 코드와 초대 링크로는 더 이상 들어올 수 없어요.</b> 이미 들어온 식구는 그대로예요.</p>
                  <div className="row2"><button className="btn ghost" onClick={() => setConfirm(null)}>취소</button>
                    <button className="btn primary" disabled={busy} onClick={() => run(async () => { const b = await backend.rotateByeolchaeCode(space.id); onEnter(b, true); setConfirm(null); toast(`새 코드: ${b.code}`) })}>새 코드 만들기</button></div>
                </div>
              ) : <button className="btn small" onClick={() => setConfirm('rotate')}>코드 바꾸기</button>}
              {confirm === 'close' ? (
                <div className="danger-box">
                  <p>별채를 닫으면 <b>모든 식구가 더 이상 들어올 수 없고</b>, 대화도 볼 수 없어요. 되돌릴 수 없어요.</p>
                  <div className="row2"><button className="btn ghost" onClick={() => setConfirm(null)}>취소</button>
                    <button className="btn primary" disabled={busy} onClick={() => run(async () => { await backend.closeByeolchae(space.id); toast('별채를 닫았어요. 모두의 집으로 돌아갈게요.'); onExit(); onClose() })}>별채 닫기</button></div>
                </div>
              ) : <button className="btn small ghost danger" onClick={() => setConfirm('close')}>별채 닫기</button>}
            </div>
          )}

          <div className="row2">
            <button className="btn" onClick={() => { onExit(); onClose() }}>🏠 모두의 집으로</button>
            {!space.isOwner && (confirm === 'leave' ? (
              <button className="btn ghost danger" disabled={busy} onClick={() => run(async () => { await backend.leaveByeolchae(space.id); toast('별채에서 나왔어요. 다시 오려면 코드가 필요해요.'); onExit(); onClose() })}>정말 나가기</button>
            ) : <button className="btn ghost" onClick={() => setConfirm('leave')}>이 별채에서 나가기</button>)}
          </div>
        </div>
      )}

      {tab === 'make' && (
        <div>
          <label className="small" htmlFor="bc-name"><b>별채 이름</b> <span className="muted">(2~20자, 식구들에게만 보여요)</span></label>
          <input id="bc-name" value={name} maxLength={24} placeholder={defaultName} onChange={(e) => setName(e.target.value)} />
          <p className="small muted">예: 수요 셀모임, 민지네 거실, 고3 친구들</p>
          <button className="btn primary wide" disabled={busy} onClick={() => run(async () => { const b = await backend.createByeolchae(name.trim() || defaultName); onEnter(b); toast(`🏡 ${b.name} 별채를 만들었어요! 초대 링크를 보내 보세요`); setTab('here') })}>
            {busy ? '만드는 중…' : '🏡 별채 만들기'}
          </button>
        </div>
      )}

      {tab === 'join' && (
        <div>
          <label className="small" htmlFor="bc-code"><b>초대 코드</b> <span className="muted">(6자리)</span></label>
          <input id="bc-code" className="code-input" value={code} maxLength={12} autoComplete="off" autoCapitalize="characters" placeholder="예: 7K3QXM"
            onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && document.getElementById('bc-join')?.click()} />
          <button id="bc-join" className="btn primary wide" disabled={busy || code.replace(/[^A-Z0-9]/gi, '').length < 6}
            onClick={() => run(async () => { const b = await backend.joinByeolchae(code); onEnter(b); toast(`🏡 ${b.name} 별채에 들어왔어요`); onClose() })}>
            {busy ? '확인 중…' : '들어가기'}
          </button>
        </div>
      )}

      {tab === 'mine' && (
        <div className="bc-list">
          {mine === null && <p className="muted small">불러오는 중…</p>}
          {mine?.length === 0 && <p className="muted small">아직 들어가 본 별채가 없어요. 새로 만들거나 초대 코드로 들어가 보세요.</p>}
          {mine?.map((b) => (
            <button key={b.id} className={`room-card ${space?.id === b.id ? 'here' : ''}`} disabled={space?.id === b.id}
              onClick={() => run(async () => { const info = await backend.enterByeolchae(b.id); onEnter(info); toast(`🏡 ${info.name} 별채로 왔어요`); onClose() })}>
              <span className="bc-icon" aria-hidden>🏡</span>
              <span><b>{b.name}</b>{space?.id === b.id ? ' · 지금 여기' : ''}<small>{b.isOwner ? '내가 만든 별채' : '초대받은 별채'}</small></span>
            </button>
          ))}
          <p className="small muted">30일 동안 아무도 오지 않은 별채는 자동으로 정리돼요.</p>
        </div>
      )}

      {err && <p className="error" role="alert">{err}</p>}
    </Sheet>
  )
}
