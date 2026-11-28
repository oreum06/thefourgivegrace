// 아바타 9종 (8종 + 삽살개) (사용자 제공 원본에서 배경만 투명하게 오려 냄 — 그림은 그대로)
// 이름은 원본 파일 이름에서 가져온 임시 이름이에요. TODO(owner): 최종 이름 확정
export const AVATARS = [
  { id: 'avatar-01', name: '꽃무늬 카디건', src: 'avatars/avatar-01.webp' },
  { id: 'avatar-02', name: '토끼 인형', src: 'avatars/avatar-02.webp' },
  { id: 'avatar-03', name: '별빛 마을 소년', src: 'avatars/avatar-03.webp' },
  { id: 'avatar-04', name: '책을 품은 소녀', src: 'avatars/avatar-04.webp' },
  { id: 'avatar-05', name: '강아지 후드', src: 'avatars/avatar-05.webp' },
  { id: 'avatar-06', name: '별빛 쿠키', src: 'avatars/avatar-06.webp' },
  { id: 'avatar-07', name: '야구 소녀', src: 'avatars/avatar-07.webp' },
  { id: 'avatar-08', name: '봄 시골 소녀', src: 'avatars/avatar-08.webp' },
  // 삽살개: 네 발 강아지라 서 있는 친구들보다 작게 (scale: 키 비율)
  // 자세 6가지 × 목줄(collar) 있음/없음 — 산책할 때 목줄 버전
  { id: 'avatar-09', name: '삽살개', src: 'avatars/avatar-09.webp', scale: 0.67, dog: true },
]
export const AVATAR_IDS = AVATARS.map((a) => a.id)
const DOG_POSES = ['idle', 'wave', 'sleep', 'run', 'tilt', 'bow']
export const dogPose = (pose, collar) => `avatars/sapsal/${collar ? 'collar' : 'plain'}-${DOG_POSES.includes(pose) ? pose : 'idle'}.webp`
export const DOG_IMAGES = DOG_POSES.flatMap((p) => [dogPose(p, false), dogPose(p, true)])
export const isDog = (id) => !!AVATARS.find((a) => a.id === id)?.dog
export const avatarById = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0]
