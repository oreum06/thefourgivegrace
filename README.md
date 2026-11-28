# ✧ 별사이 · 별과 별 사이, 마음과 마음 사이

[새벽빛 우리집(pocket-chapel)](https://github.com/oreum06/pocket-chapel)의 후속작이에요.
이번에는 신앙이 있든 없든 **누구나** 들어와 머물고, 인사하고, 식탁 위 **더포(THE FOUR)** 책을 펼쳐 볼 수 있는 작은 집이에요.

## 둘러보기
| 화면 | 할 수 있는 일 |
|---|---|
| 🏠 **안방** (첫 화면) | 식탁 위 **더포 책**을 누르면 바로 읽어요 · 고양이 · 벽난로 · 창문 → 마당 |
| 🌷 **꽃마당** | 문 → 안방 · 고양이 · 차 한잔 · 꽃에 물 주기 |
| 💬 **소통** | 지금 같은 공간에 있는 사람, 최근 대화 30개, 이름을 눌러 차단·신고 |
| 📖 **더포** | 북릿 한 권(앞표지 → 1·2쪽 → 3·4쪽 → 뒷표지) + 네 가지 이야기 + 💌 친구에게 보내기 |
| ⭐ **나의 별** | 이름·아바타 바꾸기, 혼자 머무르기, 소리 끄기, 움직임 줄이기, 차단 목록, 내 정보 지우기 |

- 바닥을 누르거나 **방향키/WASD**로 걸어요. 가구 위로는 올라가지 않아요.
- 🐕 **삽살개와 산책**: 사람 캐릭터가 삽살개를 눌러 **산책 신청** → 강아지가 **같이 갈래요**를 누르면 목줄을 해요. 줄 길이 안에서는 강아지 마음대로 뛰어다니고, 줄보다 멀어지면 주인 쪽으로 당겨져요 (다른 공간으로 가도 함께). 둘 중 누구든 **산책 그만하기**로 끝낼 수 있어요.
  - 삽살개만의 표현 **🐾 산책하자!**, 30초 가만히 있으면 잠들어요 💤
  - 목줄은 두 사람이 서로를 산책 상대로 가리킬 때만 그려져서 한쪽이 꾸며 낼 수 없어요
- 👋 인사 · 💗 하트 · 😊 미소, 말풍선 채팅(120자)
- **혼자 머무르기**: 다른 사람과 연결하지 않고 조용히 머물러요.
- **더포 둘러보기**: 이름을 정하지 않아도 첫 화면에서 바로 읽을 수 있고, `#/the-four/book` 링크로 친구에게 보낼 수 있어요.
- 북릿은 큰 화면에서 두 쪽 펼침, 휴대폰에서는 한 쪽씩. 스와이프·버튼·방향키로 넘기고, 눌러서 크게 보기, **가 글로 읽기**(화면 읽기 프로그램용 본문)도 있어요. 읽던 곳은 이 기기에만 기억해요.

## 구성
| 부분 | 무엇으로 | 비용 |
|---|---|---|
| 웹사이트 | React + Framer Motion (Vite) → **GitHub Pages** | 무료 |
| 익명 입장·대화·차단·신고 | **Supabase** (익명 로그인 + Postgres + RLS + 서버 함수) | 무료 플랜 |
| 실시간 위치·감정 표현 | **Supabase Realtime** 비공개 채널 | 무료 플랜 |

Supabase 설정이 없으면 **연습 모드**로 열려요. 같은 기기의 다른 탭끼리만 함께할 수 있고(탭마다 다른 사람), 화면 위에 `연습 모드`라고 표시돼요.

## 처음 설정하기 (한 번만)

### 1. Supabase 만들기
1. [supabase.com](https://supabase.com) → **New project** (지역: Northeast Asia (Seoul) 추천)
   - 새벽빛 우리집과는 **다른 프로젝트**로 만드는 걸 추천해요.
2. **Authentication → Sign In / Providers → Allow anonymous sign-ins** 켜기
3. **SQL Editor → New query** → `supabase/setup.sql` 전체 붙여넣기 → **Run**
4. (추천) **Database → Extensions → pg_cron** 켜고 3번을 한 번 더 실행 → 오래된 대화가 매일 자동 정리돼요
5. **Project Settings → API** 에서 Project URL과 `anon`(publishable) 키 복사

### 2. GitHub에 값 넣기
저장소 **Settings → Secrets and variables → Actions → Variables 탭 → New repository variable**
| 이름 | 값 |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | anon / publishable key |
| `SOCIAL_ENABLED` (선택) | `false`로 두면 대화 기능만 잠시 꺼져요 (운영자 부재 시) |

> anon key는 웹사이트에 들어가도록 만들어진 공개용 키예요. **service_role / secret 키는 절대 넣지 마세요.**

### 3. GitHub Pages 켜기
**Settings → Pages → Source: GitHub Actions** → **Actions** 탭 → **GitHub Pages 배포 → Run workflow**

### 4. 운영자 등록
앱에서 **나의 별** 맨 아래 `내 고유번호`를 복사 → Supabase SQL Editor에서:
```sql
insert into public.admins (user_id, note) values ('복사한-고유번호', '운영자 이름');
```
새로고침하면 나의 별에 **🛡️ 운영자: 신고 관리** 버튼이 생겨요. (메시지 숨기기, 채팅 24시간/7일 제한, 조치 없음 — 이유와 처리자가 기록돼요)

## 안전과 개인정보
- 이메일·전화번호·실명·신앙 여부는 묻지도 저장하지도 않아요.
- 채팅은 서버 함수(`send_message`)로만 저장돼요: 보낸 사람 이름은 서버가 붙이고, 120자·10초당 5개·같은 말 반복 금지·채팅 제한을 서버에서 검사해요.
- 대화는 7일, 처리된 신고는 30일 뒤 정리돼요(pg_cron). 신고된 메시지는 검토를 위해 남을 수 있어요.
- 더포를 읽었는지는 이 기기(localStorage)에만 남고 서버로 보내지 않아요.
- 차단: 내 화면에서 상대의 아바타·메시지·감정 표현을 숨겨요. 상대에게 알리지 않아요.

### 알려진 한계 (다음 단계)
- 위치·감정 표현은 Realtime Broadcast라, 로그인한 사용자가 마음먹고 조작하면 다른 사람 위치를 흉내 낼 수 있어요(채팅은 서버 확정이라 불가). 필요하면 Edge Function 경유로 바꿀 수 있어요.
- 정원(12명) 제한은 Presence 기준이라 동시에 많이 들어오면 잠깐 넘을 수 있어요.
- 익명 계정은 브라우저를 바꾸면 새로 만들 수 있어 제재를 피할 수 있어요. 공개 범위를 넓히기 전에 CAPTCHA 등을 검토하세요.

## 개발
```bash
npm install
npm run dev      # http://localhost:5173 (연습 모드)
npm test         # 입력 검증·걷기 영역·더포 구조 테스트
npm run build
```
- 에셋 목록: [`docs/ASSET_MANIFEST.md`](docs/ASSET_MANIFEST.md)
- 공간·물건 위치: `src/data/rooms.js` (좌표는 그림 기준 0~1 비율)
- 더포 본문: `src/data/theFour.js` (북릿 이미지의 글을 그대로 옮긴 단일 출처)
