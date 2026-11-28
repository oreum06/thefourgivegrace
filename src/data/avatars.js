// 아바타 8종 (사용자 제공 원본에서 배경만 투명하게 오려 냄 — 그림은 그대로)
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
]
export const AVATAR_IDS = AVATARS.map((a) => a.id)
export const avatarById = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0]
