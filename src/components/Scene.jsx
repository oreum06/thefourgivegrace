import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Avatar from './Avatar.jsx'
import Leash from './Leash.jsx'
import { walkable } from '../data/rooms.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
let uid = 0

// 그림 크기 정하기: 원본 비율 그대로, 휴대폰에서는 크게 보고 카메라가 따라다님
function useLayout(room, bottomGap) {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    window.visualViewport?.addEventListener('resize', on)
    return () => { window.removeEventListener('resize', on); window.visualViewport?.removeEventListener('resize', on) }
  }, [])
  const avail = vp.h - bottomGap
  const contain = Math.min(vp.w / room.w, avail / room.h)
  const cover = Math.max(vp.w / room.w, avail / room.h)
  const scale = vp.w < 700 ? Math.min(avail / room.h, contain * 2.6) : Math.min(cover, contain * 1.3)
  return { vp, avail, sw: room.w * scale, sh: room.h * scale }
}

export default function Scene({ room, avatars, myPos, onMove, onSpot, onSelectPeer, effects, objBubble, reduceMotion, bottomGap, dim, leashes = [], leashLen = 0.34 }) {
  const { vp, avail, sw, sh } = useLayout(room, bottomGap)
  const sceneRef = useRef(null)
  const [marks, setMarks] = useState([])

  // 카메라: 내 캐릭터가 가운데 오도록 (그림 밖이 보이지 않는 범위에서)
  const camX = sw <= vp.w ? (vp.w - sw) / 2 : clamp(vp.w / 2 - myPos.x * sw, vp.w - sw, 0)
  const camY = sh <= avail ? Math.max(0, (avail - sh) / 2) : clamp(avail * 0.62 - myPos.y * sh, avail - sh, 0)

  const handleDown = (e) => {
    if (e.button > 0) return
    const r = sceneRef.current.getBoundingClientRect()
    const p = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
    onMove(walkable(room, p))
    const id = ++uid
    setMarks((m) => [...m, { id, ...walkable(room, p) }])
    setTimeout(() => setMarks((m) => m.filter((k) => k.id !== id)), 900)
  }

  return (
    <div className={`scene-wrap ${dim ? 'dim' : ''}`} onPointerDown={handleDown}>
      <img className="scene-blur" src={room.src} alt="" draggable={false} />
      <motion.div
        ref={sceneRef}
        className="scene"
        style={{ width: sw, height: sh }}
        initial={false}
        animate={{ x: camX, y: camY }}
        transition={reduceMotion ? { duration: 0 } : { type: 'tween', duration: 1.0, ease: 'easeInOut' }}
      >
        <img className="scene-bg" src={room.src} alt={`${room.name} — ${room.desc}`} draggable={false} />

        {room.spots.map((s) => (
          <button
            key={s.id}
            className={`spot ${s.main ? 'main' : ''}`}
            style={{ left: `${s.x0 * 100}%`, top: `${s.y0 * 100}%`, width: `${(s.x1 - s.x0) * 100}%`, height: `${(s.y1 - s.y0) * 100}%` }}
            onPointerDown={(e) => { e.stopPropagation(); onSpot(s) }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSpot(s) } }}
            aria-label={s.label}
          >
            {s.main && !reduceMotion && <span className="spot-glow" aria-hidden />}
            <motion.span
              className="spot-tag"
              animate={reduceMotion ? {} : { y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: (s.x0 * 7) % 1 }}
            >
              {s.main ? '✦ ' : ''}{s.label}
            </motion.span>
          </button>
        ))}

        <AnimatePresence>
          {objBubble && (
            <motion.div
              key={objBubble.id}
              className="obj-bubble"
              style={{ left: `${objBubble.x * 100}%`, top: `${objBubble.y * 100}%` }}
              initial={{ opacity: 0, y: 6, scale: 0.7 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              {objBubble.text}
            </motion.div>
          )}
        </AnimatePresence>

        {avatars.map((a) => (
          <Avatar key={a.id} room={room} data={a} reduceMotion={reduceMotion} onSelect={a.isMe ? null : () => onSelectPeer(a)} />
        ))}

        <Leash pairs={leashes} sceneRef={sceneRef} length={leashLen} />

        <AnimatePresence>
          {marks.map((m) => (
            <motion.div key={m.id} className="mark" style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%` }} exit={{ opacity: 0 }}>
              <motion.span className="ring" initial={{ scale: 0.2, opacity: 0.9 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.7 }} />
            </motion.div>
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {effects.map((f) => (
            <motion.span
              key={f.id}
              className="float-emoji"
              style={{ left: `${f.x * 100}%`, top: `${f.y * 100}%` }}
              initial={{ opacity: 0, y: 0, scale: 0.5 }}
              animate={reduceMotion ? { opacity: [0, 1, 0] } : { opacity: [0, 1, 1, 0], y: -80 - f.r * 40, x: (f.r - 0.5) * 60, scale: 1.2 }}
              transition={{ duration: 1.8, ease: 'easeOut' }}
            >
              {f.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
