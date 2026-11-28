// ===== 앱 설정 =====
// Supabase 값은 GitHub 저장소 Variables(SUPABASE_URL, SUPABASE_ANON_KEY) 또는 .env 파일로 넣어요.
// 값이 없으면 "연습 모드"로 동작해요 (같은 기기의 다른 탭끼리만 함께하기).
// ⚠️ service_role / secret 키는 절대 넣지 마세요. publishable(anon) 키만 넣어요.
export const CONFIG = {
  appName: '별사이',
  // 주소 끝에 /rest/v1/ 등이 붙어 있어도 괜찮게 (Data API 화면에서 복사하면 붙어 있어요)
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, ''),

  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim(),

  // 운영자가 없을 때 소통(채팅)을 잠시 끄고 싶으면 GitHub Variable SOCIAL_ENABLED=false
  socialEnabled: (import.meta.env.VITE_SOCIAL_ENABLED ?? 'true') !== 'false',

  roomCapacity: 12, // 한 공간 최대 인원
  recentMessages: 30, // 소통 패널에 보이는 최근 대화 수
  emoteCooldownMs: 2000,
}
