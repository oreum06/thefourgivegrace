import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { bgmEnabled, enterMusic, playTitle } from '../lib/titleMusic.js'

// 처음 들어갈 때: 안방 위로 로고가 빛나며 떠오르고, 노래가 흘러요
export default function Splash({ onDone, reduceMotion }) {
  const [ready, setReady] = useState(false) // 로고가 다 떠오른 뒤 "들어가기" 안내
  const leaving = useRef(false)

  useEffect(() => {
    if (bgmEnabled()) playTitle() // 자동 재생이 허락되면 바로 시작 (음악을 꺼 둔 사람은 제외)
    const t = setTimeout(() => setReady(true), reduceMotion ? 300 : 1600)
    return () => clearTimeout(t)
  }, [reduceMotion])

  const enter = () => {
    if (leaving.current) return
    leaving.current = true
    enterMusic() // 타이틀 → 배경 음악 「쉴 만한 물가로」 (계속 반복)
    onDone()
  }

  return (
    <motion.div
      className="splash"
      role="button"
      tabIndex={0}
      aria-label="별사이 들어가기"
      onClick={enter}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter() } }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 0.9 } }}
    >
      <img className="splash-bg" src="rooms/anbang.webp" alt="" />
      <div className="splash-veil" />
      {!reduceMotion && Array.from({ length: 14 }, (_, i) => (
        <motion.span
          key={i}
          className="splash-star"
          style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 90}%` }}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0], scale: [0.4, 1, 0.4] }}
          transition={{ duration: 2.6 + (i % 4) * 0.6, repeat: Infinity, delay: (i % 7) * 0.4 }}
        >✦</motion.span>
      ))}
      <motion.img
        className="splash-logo"
        src="brand/logo.webp"
        alt="별사이 BYEOLSAI"
        initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.94, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: 1.6, ease: [0.2, 0.7, 0.2, 1] }}
      />
      <motion.p
        className="splash-tag"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: reduceMotion ? 0 : 1.0, duration: 1 }}
      >
        별과 별 사이, 마음과 마음 사이.
      </motion.p>
      <motion.p
        className="splash-tap"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: reduceMotion ? 1 : [0.45, 1, 0.45] } : { opacity: 0 }}
        transition={{ duration: 2.2, repeat: Infinity }}
      >
        ✦ 눌러서 들어가기 ✦
      </motion.p>
    </motion.div>
  )
}
