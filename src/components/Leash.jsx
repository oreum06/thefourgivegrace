import { useEffect, useRef } from 'react'

// 산책 목줄: 사람의 손 → 강아지 목걸이를 잇는 줄
// 아바타는 걷고 둥실거리며 계속 움직이니까, 매 프레임 실제 그림 위치를 읽어서 다시 그려요.
export default function Leash({ pairs, sceneRef, length = 0.34 }) {
  const pathRefs = useRef({})

  useEffect(() => {
    if (!pairs.length) return
    let raf
    const tick = () => {
      const scene = sceneRef.current
      if (scene) {
        const sr = scene.getBoundingClientRect()
        for (const { human, dog } of pairs) {
          const el = pathRefs.current[human + dog]
          const hi = scene.querySelector(`[data-avid="${CSS.escape(human)}"] .av-img`)
          const di = scene.querySelector(`[data-avid="${CSS.escape(dog)}"] .av-img`)
          if (!el) continue
          if (!hi || !di) { el.forEach((p) => p.setAttribute('d', '')); continue }
          const h = hi.getBoundingClientRect()
          const d = di.getBoundingClientRect()
          const toRight = d.left + d.width / 2 > h.left + h.width / 2
          // 손: 강아지 쪽 옆구리 높이 / 목걸이: 강아지 얼굴 아래
          const hx = h.left + h.width / 2 + (toRight ? 0.24 : -0.24) * h.width - sr.left
          const hy = h.top + h.height * 0.56 - sr.top
          const dx = d.left + d.width / 2 + (toRight ? -0.06 : 0.06) * d.width - sr.left
          const dy = d.top + d.height * 0.64 - sr.top
          // 줄이 남으면 축 늘어지고, 끝까지 당겨지면 팽팽하게
          const L = length * sr.height * 1.15
          const chord = Math.hypot(dx - hx, dy - hy)
          const sag = Math.max(3, Math.min(120, Math.sqrt(Math.max(0, L * L - chord * chord)) * 0.42))
          const path = `M${hx.toFixed(1)},${hy.toFixed(1)} Q${((hx + dx) / 2).toFixed(1)},${(Math.max(hy, dy) + sag).toFixed(1)} ${dx.toFixed(1)},${dy.toFixed(1)}`
          el.forEach((p) => p.setAttribute('d', path))
        }
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [pairs, sceneRef, length])

  if (!pairs.length) return null
  return (
    <svg className="leash" aria-hidden>
      {pairs.map(({ human, dog }) => (
        <g key={human + dog} ref={(g) => { if (g) pathRefs.current[human + dog] = [...g.querySelectorAll('path')]; else delete pathRefs.current[human + dog] }}>
          <path className="leash-rope" />
          <path className="leash-shine" />
        </g>
      ))}
    </svg>
  )
}
