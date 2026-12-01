import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { avatarById, dogPose } from '../data/avatars.js'
import { playSfx } from '../lib/sfx.js'

const SPEED = 0.34 // 1초에 그림 높이의 34%만큼 걸어감

// 가만히: 둥실둥실 / 걸을 때: 통통 / 인사: 깡충
const bodyVariants = {
  idle: {
    y: [0, -10, 0], rotate: [0, 1.2, 0, -1.2, 0], scaleX: 1, scaleY: 1,
    transition: { y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }, rotate: { duration: 6.4, repeat: Infinity, ease: 'easeInOut' } },
  },
  walk: {
    y: [0, -12, 0], rotate: [-4, 4, -4], scaleX: [1.03, 0.98, 1.03], scaleY: [0.96, 1.03, 0.96],
    transition: { duration: 0.34, repeat: Infinity, ease: 'easeInOut', rotate: { duration: 0.68, repeat: Infinity, ease: 'easeInOut' } },
  },
  hop: { y: [0, -26, 0, -12, 0], scaleY: [1, 1.05, 0.93, 1.02, 1], rotate: 0, transition: { duration: 0.7, ease: 'easeOut' } },
  still: { y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
}
const shadowVariants = {
  idle: { scale: [1, 0.85, 1], opacity: [0.3, 0.2, 0.3], transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } },
  walk: { scale: [1, 0.88, 1], opacity: [0.3, 0.22, 0.3], transition: { duration: 0.34, repeat: Infinity } },
  hop: { scale: [1, 0.7, 1], opacity: [0.3, 0.15, 0.3], transition: { duration: 0.7 } },
  still: { scale: 1, opacity: 0.3 },
}

export default function Avatar({ room, data, reduceMotion, onSelect }) {
  const { id, x, y, avatar, nickname, lines, emote, hopAt, isMe, leashed } = data
  const [prev, setPrev] = useState({ x, y })
  const [walk, setWalk] = useState(null)
  const [facingLeft, setFacingLeft] = useState(false)
  const [hopping, setHopping] = useState(false)

  // 목적지가 바뀐 바로 그 렌더에서 걷는 시간을 계산 (순간이동 없이 걸어감)
  if (prev.x !== x || prev.y !== y) {
    const dx = (x - prev.x) * (room.w / room.h)
    const dy = y - prev.y
    const dist = Math.hypot(dx, dy)
    setPrev({ x, y })
    if (dist > 0.002) {
      if (Math.abs(dx) > 0.004) setFacingLeft(dx < 0)
      setWalk({ duration: Math.min(4, Math.max(0.1, dist / SPEED)), id: Math.random() })
    }
  }
  useEffect(() => {
    if (!walk) return
    const t = setTimeout(() => setWalk(null), walk.duration * 1000 + 60)
    return () => clearTimeout(t)
  }, [walk])
  useEffect(() => {
    if (!hopAt) return
    setHopping(true)
    const t = setTimeout(() => setHopping(false), 720)
    return () => clearTimeout(t)
  }, [hopAt])

  const { floor, charH } = room
  const depth = 0.82 + ((y - floor.y0) / (floor.y1 - floor.y0)) * 0.25
  const mode = reduceMotion ? 'still' : walk ? 'walk' : hopping ? 'hop' : 'idle'
  const a = avatarById(avatar)
  const tapRef = useRef(null)

  // 삽살개: 30초 동안 가만히 있으면 잠들어요 (움직이거나 말하면 깨요)
  const [asleep, setAsleep] = useState(false)
  useEffect(() => {
    if (!a.dog) return
    setAsleep(false)
    const t = setTimeout(() => setAsleep(true), 30000)
    return () => clearTimeout(t)
  }, [a.dog, x, y, emote, lines?.length])
  // 잠드는 순간 쿨쿨 소리 한 번
  useEffect(() => { if (asleep) playSfx('dog-sleep', 0.5) }, [asleep])
  // 자세: 걷기 → 달리기, 인사 → 손 흔들기, 산책하자 → 놀자 자세, 미소·하트 → 고개 갸웃
  const EMOTE_POSE = { wave: 'wave', letswalk: 'bow', letswalk3: 'bow', smile: 'tilt', heart: 'tilt', tea: 'tilt', water: 'tilt', fire: 'tilt', flower: 'tilt', rest: 'sleep' }
  const pose = walk ? 'run' : emote?.kind && EMOTE_POSE[emote.kind] ? EMOTE_POSE[emote.kind] : asleep ? 'sleep' : 'idle'
  const src = a.dog ? dogPose(avatar, pose, leashed) : a.src

  return (
    <motion.div
      className="av-anchor"
      data-avid={id}
      data-dog={a.dog ? '1' : undefined}
      initial={false}
      animate={{ left: `${x * 100}%`, top: `${y * 100}%`, scale: depth }}
      transition={walk ? { duration: walk.duration, ease: walk.duration < 0.3 ? 'linear' : [0.33, 0, 0.25, 1] } : { duration: 0 }}
      style={{ zIndex: Math.round(y * 1000), '--ch': `${charH * (a.scale || 1) * 100}cqh` }}
    >
      <motion.div className="av-shadow" variants={shadowVariants} animate={mode} />
      {isMe && <div className="av-me-glow" aria-hidden />}
      <motion.div className="av-flip" animate={{ scaleX: facingLeft ? -1 : 1 }} transition={{ type: 'spring', stiffness: 500, damping: 26 }}>
        <motion.img key={mode} className="av-img" src={src} alt="" draggable={false} variants={bodyVariants} animate={a.dog && pose === 'sleep' ? 'still' : mode} />
      </motion.div>
      {/* 다른 사람을 누르면 메뉴 (인사·차단·신고) */}
      {!isMe && onSelect && (
        <button
          ref={tapRef}
          className="av-hit"
          aria-label={`${nickname} 메뉴 열기`}
          onPointerDown={(e) => { e.stopPropagation(); onSelect() }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect() } }}
        />
      )}
      <div className={`av-name ${isMe ? 'me' : ''}`}>{isMe ? '나 · ' : ''}{nickname}{a.dog && pose === 'sleep' ? ' 💤' : ''}</div>
      {/* 채팅 말풍선: 새 말은 아래에 한 줄씩 */}
      <AnimatePresence>
        {lines?.length > 0 && (
          <motion.div
            key="talk"
            className="av-bubble"
            layout
            initial={{ opacity: 0, y: 8, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
          >
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <motion.p
                  key={l.key}
                  className="av-line"
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {l.text}
                </motion.p>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
      {/* 감정 표현은 따로 작게 */}
      <AnimatePresence>
        {emote && (
          <motion.div
            key={emote.key}
            className={`av-emote ${lines?.length ? 'side' : ''}`}
            initial={{ opacity: 0, y: 8, scale: 0.7 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
          >
            {emote.text}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
