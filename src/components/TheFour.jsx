import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BOOK_PAGES, CONTENT, THE_FOUR_INTRO, contentBySlug, pageById } from '../data/theFour.js'
import { store } from '../lib/store.js'
import { duckMusic } from '../lib/titleMusic.js'

// 링크 나누기 (친구에게 더포 보내기)
export async function shareLink(path, title, toast) {
  const url = `${location.origin}${location.pathname}#${path}`
  const data = { title, text: `${title} — 별사이에서 함께 읽어요`, url }
  try {
    if (navigator.share) { await navigator.share(data); return }
  } catch (e) { if (e?.name === 'AbortError') return }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 원하는 곳에 붙여 넣어 보내 보세요.') }
  catch { toast(url) }
}

// ================= 더포 목록 =================
export function TheFourList({ go, toast }) {
  const book = CONTENT.find((c) => c.type === 'book')
  const stories = CONTENT.filter((c) => c.type === 'message')
  const last = store.get('four-last')
  return (
    <div className="page four-page">
      <div className="four-hero" style={{ backgroundImage: 'url(bg/four-1.webp)' }}>
        <div className="four-hero-in">
          <p className="eyebrow">더포 · THE FOUR</p>
          <h1>{THE_FOUR_INTRO.title}</h1>
          <p className="lead">{THE_FOUR_INTRO.lead}</p>
          <p className="sub">{THE_FOUR_INTRO.body}</p>
        </div>
      </div>

      <div className="page-body">
        {book && (
          <button className="book-card" onClick={() => go('/the-four/book')}>
            <img src={book.thumbnail} alt="" />
            <div>
              <span className="chip">북릿 한 권</span>
              <h2>{book.title}</h2>
              <p>{book.description}</p>
              <span className="link-like">{last && last !== 'cover-front' ? '이어서 읽기 ›' : '펼쳐 읽기 ›'}</span>
            </div>
          </button>
        )}

        <h3 className="section-title">네 가지 이야기</h3>
        <div className="story-grid">
          {stories.map((s) => (
            <button key={s.id} className="story-card" onClick={() => go('/the-four/' + s.slug)} style={{ backgroundImage: `url(${s.background})` }}>
              <span className="story-symbol" aria-hidden>{s.symbol}</span>
              <span className="story-no">이야기 0{s.order}</span>
              <span className="story-title">{s.title}</span>
            </button>
          ))}
        </div>

        <div className="share-box">
          <p>마음에 닿았다면, 소중한 사람에게도 이 이야기를 건네 보세요.</p>
          <button className="btn" onClick={() => shareLink('/the-four/book', '더포 : THE FOUR', toast)}>💌 친구에게 보내기</button>
        </div>
        <p className="fine">별사이는 기독교의 사랑과 복음 이야기를 소개하는 공간이에요. 읽거나 읽지 않는 것 모두 자유로운 선택이며, 무엇을 읽었는지는 기록하거나 다른 사람에게 알리지 않아요.</p>
      </div>
    </div>
  )
}

// ================= 개별 이야기 =================
export function StoryPage({ slug, go, toast }) {
  const s = contentBySlug(slug)
  if (!s || s.type !== 'message') {
    return (
      <div className="page center-page">
        <p>찾는 이야기가 없어요.</p>
        <button className="btn" onClick={() => go('/the-four')}>더포 목록으로</button>
      </div>
    )
  }
  const p = pageById(s.pageId)
  const idx = CONTENT.filter((c) => c.type === 'message').findIndex((c) => c.slug === slug)
  const stories = CONTENT.filter((c) => c.type === 'message')
  const next = stories[idx + 1]
  const prev = stories[idx - 1]
  return (
    <div className="page story-page" style={{ backgroundImage: `url(${s.background})` }}>
      <div className="page-top">
        <button className="btn small" onClick={() => go('/the-four')}>‹ 목록</button>
      </div>
      <article className="story-sheet">
        <p className="eyebrow">이야기 0{s.order} · THE FOUR</p>
        <h1><span className="story-symbol inline" aria-hidden>{s.symbol}</span>{s.title}</h1>
        <div className="story-text">
          {p.accessibleText.split('\n\n').map((para, i) => (
            <p key={i} className={i > 0 ? 'callout' : ''}>{para.replace(/\n/g, ' ')}</p>
          ))}
        </div>
        <p className="refs">{p.refs}</p>
        <div className="row">
          <button className="btn" onClick={() => { store.set('four-last', p.id); go('/the-four/book') }}>📖 책에서 이 쪽 보기</button>
          <button className="btn ghost" onClick={() => shareLink('/the-four/' + slug, s.title, toast)}>💌 보내기</button>
        </div>
        <div className="story-nav">
          {prev ? <button className="btn small" onClick={() => go('/the-four/' + prev.slug)}>‹ 이전 이야기</button> : <span />}
          {next ? <button className="btn small primary" onClick={() => go('/the-four/' + next.slug)}>다음 이야기 ›</button>
            : <button className="btn small primary" onClick={() => { store.set('four-last', 'cover-back'); go('/the-four/book') }}>마지막 표지 ›</button>}
        </div>
      </article>
    </div>
  )
}

// ================= 북릿 뷰어 =================
function useWide() {
  const q = () => window.innerWidth >= 760 && window.innerWidth > window.innerHeight * 1.05
  const [w, setW] = useState(q)
  useEffect(() => {
    const on = () => setW(q())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return w
}

// 실제 책 구조: 앞표지 단독 → [1|2] → [3|4] → … → 뒷표지 단독
function buildSteps(spread) {
  const front = BOOK_PAGES.filter((p) => p.type === 'front-cover')
  const inner = BOOK_PAGES.filter((p) => p.type === 'interior')
  const back = BOOK_PAGES.filter((p) => p.type === 'back-cover')
  if (!spread) return BOOK_PAGES.map((p) => [p])
  const steps = front.map((p) => [p])
  for (let i = 0; i < inner.length; i += 2) steps.push(inner[i + 1] ? [inner[i], inner[i + 1]] : [inner[i], null]) // 홀수면 빈 종이
  back.forEach((p) => steps.push([p]))
  return steps
}

export function BookViewer({ onClose, reduceMotion, toast }) {
  const wide = useWide()
  const [spreadPref, setSpreadPref] = useState(() => store.get('four-spread', true))
  const spread = wide && spreadPref
  const steps = useMemo(() => buildSteps(spread), [spread])
  const [pageId, setPageId] = useState(() => store.get('four-last') || 'cover-front')
  const idx = Math.max(0, steps.findIndex((s) => s.some((p) => p?.id === pageId)))
  const [dir, setDir] = useState(1)
  const [textMode, setTextMode] = useState(false)
  const [zoom, setZoom] = useState(false)
  const swipe = useRef(null)
  const closeRef = useRef(null)

  const goTo = useCallback((i) => {
    const n = Math.max(0, Math.min(steps.length - 1, i))
    if (n === idx) return
    setDir(n > idx ? 1 : -1)
    setZoom(false)
    setPageId(steps[n][0].id)
  }, [idx, steps])

  useEffect(() => { store.set('four-last', pageId) }, [pageId])
  useEffect(() => { closeRef.current?.focus() }, [])
  useEffect(() => {
    const on = (e) => {
      if (e.key === 'ArrowRight') goTo(idx + 1)
      else if (e.key === 'ArrowLeft') goTo(idx - 1)
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [idx, goTo, onClose])

  // 다음 쪽 그림 미리 불러오기
  useEffect(() => {
    for (const s of [steps[idx + 1], steps[idx - 1]]) s?.forEach((p) => { if (p) new Image().src = p.image })
  }, [idx, steps])

  const step = steps[idx]
  const isCover = step.length === 1

  // ---------- 목소리로 듣기 (쪽마다 녹음, 펼침면은 왼쪽 → 오른쪽 순서) ----------
  const voices = step.filter((p) => p?.voice)
  const audio = useRef(null)
  const [voice, setVoice] = useState(null) // { i, progress }
  const stopVoice = useCallback(() => {
    const a = audio.current
    if (a) { a.onended = null; a.ontimeupdate = null; a.pause(); audio.current = null }
    setVoice(null)
    duckMusic(false)
  }, [])
  const playVoice = (i = 0) => {
    const p = voices[i]
    if (!p) { stopVoice(); return }
    if (audio.current) { audio.current.onended = null; audio.current.pause() }
    const a = new Audio(p.voice)
    audio.current = a
    duckMusic(true)
    setVoice({ i, progress: 0 })
    a.ontimeupdate = () => a.duration && setVoice((v) => (v ? { ...v, progress: (i + a.currentTime / a.duration) / voices.length } : v))
    a.onended = () => playVoice(i + 1)
    a.play().catch(() => { stopVoice(); toast('목소리를 재생하지 못했어요. 다시 눌러 주세요.') })
  }
  // 쪽을 넘기거나 닫으면 멈춤
  useEffect(() => stopVoice, [idx, spread, stopVoice])
  const label = step.map((p) => (p ? (p.type === 'front-cover' ? '앞표지' : p.type === 'back-cover' ? '뒷표지' : `${p.id.split('-')[1]}쪽`) : '빈 면')).join(' · ')

  return (
    <motion.div
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label="더포 북릿 읽기"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ backgroundImage: 'url(bg/four-3.webp)' }}
    >
      <div className="viewer-top">
        <button ref={closeRef} className="btn small" onClick={onClose}>✕ 닫기</button>
        <span className="viewer-label" aria-live="polite">{label} <small>({idx + 1}/{steps.length})</small></span>
        <div className="viewer-tools">
          {wide && (
            <button className="btn small ghost" onClick={() => { setSpreadPref(!spreadPref); store.set('four-spread', !spreadPref) }}>
              {spreadPref ? '한 쪽씩' : '펼쳐 보기'}
            </button>
          )}
          <button className={`btn small ${textMode ? 'sel' : 'ghost'}`} aria-pressed={textMode} onClick={() => setTextMode(!textMode)}>가 글로 읽기</button>
        </div>
      </div>

      <div
        className="viewer-stage"
        onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY } }}
        onPointerUp={(e) => {
          const s = swipe.current; swipe.current = null
          if (!s || zoom) return
          const dx = e.clientX - s.x
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) goTo(idx + (dx < 0 ? 1 : -1))
        }}
      >
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={step.map((p) => p?.id).join('+') + (textMode ? 't' : '')}
            className={`book ${isCover ? 'single' : 'double'} ${zoom ? 'zoom' : ''}`}
            custom={dir}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 40 * dir, rotateY: -8 * dir }}
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -40 * dir, rotateY: 8 * dir }}
            transition={{ duration: reduceMotion ? 0 : 0.32, ease: 'easeOut' }}
          >
            {step.map((p, i) =>
              !p ? <div key={'blank' + i} className="book-page blank" aria-label="빈 면" /> : textMode ? (
                <div key={p.id} className="book-page text">
                  {p.title && <h2>{p.symbol} {p.title}</h2>}
                  {p.accessibleText.split('\n\n').map((t, k) => <p key={k} className={k > 0 ? 'callout' : ''}>{t}</p>)}
                  {p.refs && <p className="refs">{p.refs}</p>}
                </div>
              ) : (
                <button key={p.id} className={`book-page img ${p.type}`} onClick={() => setZoom(!zoom)} aria-label={`${p.altText}. 눌러서 ${zoom ? '작게' : '크게'} 보기`}>
                  <img src={p.image} alt={p.altText} draggable={false} />
                </button>
              ),
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="dots viewer-dots" aria-hidden>
        {steps.map((s, i) => <span key={i} className={i === idx ? 'on' : ''} />)}
      </div>
      <div className="viewer-bottom">
        <button className="btn" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="이전 쪽">‹ 이전</button>
        {voices.length > 0 ? (
          <button
            className={`voice-btn ${voice ? 'on' : ''}`}
            onClick={() => (voice ? stopVoice() : playVoice(0))}
            aria-label={voice ? '목소리 멈추기' : '목소리로 듣기'}
            style={{ '--p': voice ? voice.progress : 0 }}
          >
            <span className="voice-icon" aria-hidden>{voice ? '❚❚' : '▶'}</span>
            <span className="voice-label">{voice ? '멈추기' : '목소리로 듣기'}</span>
          </button>
        ) : <span className="voice-none" aria-hidden />}
        {idx < steps.length - 1
          ? <button className="btn primary" onClick={() => goTo(idx + 1)} aria-label="다음 쪽">다음 ›</button>
          : <button className="btn primary" onClick={() => shareLink('/the-four/book', '더포 : THE FOUR', toast)}>💌 보내기</button>}
      </div>
      {idx === steps.length - 1 && (
        <div className="viewer-end">
          <button className="btn small ghost" onClick={() => goTo(0)}>처음부터 다시</button>
          <button className="btn small ghost" onClick={onClose}>언제든 다시 찾아와도 좋아요 ✦</button>
        </div>
      )}
    </motion.div>
  )
}
