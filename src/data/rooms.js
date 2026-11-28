// 공간 정보. 좌표는 모두 그림 기준 비율(0~1)
// floor: 걸을 수 있는 영역 / blocks: 가구처럼 들어갈 수 없는 곳 / charH: 캐릭터 키(그림 높이 대비)
// spots: 눌러서 쓰는 물건 — stand: 그 물건 앞에 서는 자리
export const ROOMS = [
  {
    id: 'anbang',
    name: '안방',
    desc: '식탁 위에 더포 책이 놓여 있어요',
    src: 'rooms/anbang.webp',
    w: 1926, h: 816,
    floor: { x0: 0.05, x1: 0.93, y0: 0.66, y1: 0.96 },
    blocks: [
      { x0: 0.3, x1: 0.72, y0: 0, y1: 0.87 }, // 식탁과 이불
      { x0: 0, x1: 0.24, y0: 0, y1: 0.77 }, // 소파
    ],
    charH: 0.27,
    start: { x: 0.5, y: 0.93 },
    spots: [
      { id: 'book', label: '더포 읽기', action: 'the-four', x0: 0.455, y0: 0.5, x1: 0.548, y1: 0.63, stand: { x: 0.6, y: 0.93 }, main: true },
      { id: 'cat-sofa', label: '고양이', action: 'cat', x0: 0.06, y0: 0.47, x1: 0.13, y1: 0.56, stand: { x: 0.2, y: 0.85 } },
      { id: 'cat-bed', label: '고양이', action: 'cat', x0: 0.88, y0: 0.5, x1: 0.98, y1: 0.64, stand: { x: 0.86, y: 0.8 } },
      { id: 'fire', label: '벽난로', action: 'fire', x0: 0.8, y0: 0.27, x1: 0.92, y1: 0.48, stand: { x: 0.82, y: 0.72 } },
      { id: 'out', label: '마당으로', action: 'go:madang', x0: 0.04, y0: 0.02, x1: 0.16, y1: 0.26, stand: { x: 0.26, y: 0.82 } },
    ],
  },
  {
    id: 'madang',
    name: '꽃마당',
    desc: '햇살 좋은 마당에서 쉬어 가요',
    src: 'rooms/madang.webp',
    w: 1671, h: 941,
    floor: { x0: 0.05, x1: 0.95, y0: 0.73, y1: 0.97 },
    blocks: [
      { x0: 0.72, x1: 1, y0: 0, y1: 0.8 }, // 티테이블
      { x0: 0.07, x1: 0.3, y0: 0, y1: 0.8 }, // 벤치
    ],
    charH: 0.235,
    start: { x: 0.52, y: 0.82 },
    spots: [
      { id: 'door', label: '안방으로', action: 'go:anbang', x0: 0.5, y0: 0.31, x1: 0.59, y1: 0.66, stand: { x: 0.54, y: 0.76 }, main: true },
      { id: 'cat', label: '고양이', action: 'cat', x0: 0.24, y0: 0.75, x1: 0.34, y1: 0.86, stand: { x: 0.4, y: 0.86 } },
      { id: 'tea', label: '차 한잔', action: 'tea', x0: 0.74, y0: 0.5, x1: 0.95, y1: 0.7, stand: { x: 0.7, y: 0.86 } },
      { id: 'water', label: '꽃에 물 주기', action: 'water', x0: 0.81, y0: 0.78, x1: 0.93, y1: 0.96, stand: { x: 0.77, y: 0.92 } },
    ],
  },
  {
    id: 'sanchaek',
    name: '산책길',
    desc: '꽃나무 아래 시냇물 따라 걷는 길',
    src: 'rooms/sanchaek.webp',
    w: 1927, h: 816,
    floor: { x0: 0.03, x1: 0.97, y0: 0.56, y1: 0.97 },
    blocks: [
      { x0: 0, x1: 0.155, y0: 0, y1: 0.86 }, // 나무 밑동과 바위
      { x0: 0.07, x1: 0.19, y0: 0, y1: 0.65 }, // 벤치
      { x0: 0.76, x1: 1, y0: 0, y1: 0.63 }, // 꽃수레·물뿌리개·집
    ],
    charH: 0.27,
    start: { x: 0.45, y: 0.8 },
    spots: [
      { id: 'house', label: '꽃마당으로', action: 'go:madang', x0: 0.89, y0: 0.3, x1: 0.99, y1: 0.52, stand: { x: 0.86, y: 0.68 }, main: true },
      { id: 'bench', label: '벤치에서 쉬기', action: 'rest', x0: 0.07, y0: 0.57, x1: 0.19, y1: 0.66, stand: { x: 0.21, y: 0.69 } },
      { id: 'cart', label: '꽃수레', action: 'flower', x0: 0.76, y0: 0.5, x1: 0.82, y1: 0.62, stand: { x: 0.76, y: 0.69 } },
      { id: 'water', label: '꽃에 물 주기', action: 'water', x0: 0.82, y0: 0.55, x1: 0.87, y1: 0.65, stand: { x: 0.84, y: 0.7 } },
      { id: 'stream', label: '시냇물', action: 'stream', x0: 0.55, y0: 0.4, x1: 0.67, y1: 0.5, stand: { x: 0.6, y: 0.6 } },
    ],
  },
]
export const ROOM_IDS = ROOMS.map((r) => r.id)
export const roomById = (id) => ROOMS.find((r) => r.id === id) || ROOMS[0]

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// 누른 곳을 실제로 설 수 있는 자리로 바꿔 줌 (바닥 안으로, 가구 밖으로)
export function walkable(room, p) {
  const f = room.floor
  let x = clamp(p.x, f.x0, f.x1)
  let y = clamp(p.y, f.y0, f.y1)
  for (const b of room.blocks || []) {
    if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) {
      // 가장 가까운 가장자리로 (위쪽은 바닥 밖이라 제외)
      const opts = [
        { d: x - b.x0, x: b.x0 - 0.005, y },
        { d: b.x1 - x, x: b.x1 + 0.005, y },
        { d: (b.y1 - y) * (room.h / room.w), x, y: b.y1 + 0.005 },
      ].filter((o) => o.x >= f.x0 && o.x <= f.x1 && o.y <= f.y1)
      opts.sort((a, c) => a.d - c.d)
      if (opts[0]) { x = opts[0].x; y = opts[0].y }
    }
  }
  return { x, y }
}
