// 아바타 11종 (8종 + 삽살개 + 말티즈 + 도베르만) (사용자 제공 원본에서 배경만 투명하게 오려 냄 — 그림은 그대로)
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
  { id: 'avatar-09', name: '삽살개', src: 'avatars/avatar-09.webp', scale: 0.67, dog: 'sapsal' },
  // 말티즈: 앉기·달리기 두 자세 (둘 다 목걸이를 하고 있어요)
  { id: 'avatar-10', name: '말티즈', src: 'avatars/avatar-10.webp', scale: 0.67, dog: 'maltese' },
  // 도베르만: 앉기·손 인사·달리기 세 자세 (목걸이)
  { id: 'avatar-11', name: '도베르만', src: 'avatars/avatar-11.webp', scale: 0.67, dog: 'doberman' },
]
export const AVATAR_IDS = AVATARS.map((a) => a.id)
// 강아지 자세 그림 (강아지마다 가진 그림이 달라요). 자세: idle, wave, sleep, run, tilt, bow
const DOG_POSES = ['idle', 'wave', 'sleep', 'run', 'tilt', 'bow']
const DOG_KITS = {
  // 삽살개: 자세 6가지 × 목걸이 있음/없음 (산책할 때 목걸이 버전)
  sapsal: (pose, collar) => `avatars/sapsal/${collar ? 'collar' : 'plain'}-${DOG_POSES.includes(pose) ? pose : 'idle'}.webp`,
  // 말티즈: 걷기·산책하자는 달리는 그림, 잘 때는 자는 그림, 나머지는 앉은 그림
  maltese: (pose) => `avatars/maltese/${pose === 'run' || pose === 'bow' ? 'run' : pose === 'sleep' ? 'sleep' : 'idle'}.webp`,
  // 도베르만: 인사는 손 흔드는 그림, 걷기·산책하자는 달리는 그림, 잘 때는 자는 그림, 나머지는 앉은 그림
  doberman: (pose) => `avatars/doberman/${pose === 'wave' ? 'wave' : pose === 'run' || pose === 'bow' ? 'run' : pose === 'sleep' ? 'sleep' : 'idle'}.webp`,
}
const kitOf = (id) => AVATARS.find((a) => a.id === id)?.dog
export const isDog = (id) => !!kitOf(id)
export const dogPose = (avatarId, pose, collar) => (DOG_KITS[kitOf(avatarId)] || DOG_KITS.sapsal)(pose, collar)
export const DOG_IMAGES = [...new Set(AVATARS.filter((a) => a.dog).flatMap((a) => DOG_POSES.flatMap((p) => [dogPose(a.id, p, false), dogPose(a.id, p, true)])))]
export const avatarById = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0]
