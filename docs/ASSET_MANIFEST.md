# 에셋 목록 (ASSET_MANIFEST)

받은 원본 → 웹용 파일. 그림은 바꾸지 않고 크기·형식만 최적화했어요. 원본은 저장소에 넣지 않았어요(별도 보관).

## 공간 배경
| 웹 파일 | 원본 | 크기 | 쓰임 |
|---|---|---|---|
| `public/rooms/anbang.webp` | 대화에 첨부된 안방 그림 (식탁 위 더포 책) | 1926×816 | **첫 화면 · 안방** |
| `public/rooms/madang.webp` | 대화에 첨부된 마당 그림 (집 앞 정원) | 1671×941 | 꽃마당 |
| `public/rooms/sanchaek.webp` | 대화에 첨부된 산책길 그림 (꽃나무·시냇물·돌다리·꽃수레) | 1927×816 | 산책길 |

## 아바타 11종 (`THE_FOUR 캐릭터 8종.zip`)
배경을 자동으로 오려 내(rembg `isnet-anime`) 투명 WebP로 만들었어요. 그림체·비율은 그대로예요.
| id | 원본 파일 | 임시 이름 |
|---|---|---|
| avatar-01 | 01_꽃무늬_카디건_소녀의_꿈빛_마을.png | 꽃무늬 카디건 |
| avatar-02 | 02_파스텔_토끼_인형과_소녀.png | 토끼 인형 |
| avatar-03 | 03_몽글몽글_별빛_마을의_소년.png | 별빛 마을 소년 |
| avatar-04 | 04_꽃마을의_책을_품은_소녀.png | 책을 품은 소녀 |
| avatar-05 | 05_강아지_후드_소년의_행복한_산책.png | 강아지 후드 |
| avatar-06 | 06_별빛_쿠키를_품은_꿈의_소녀.png | 별빛 쿠키 |
| avatar-07 | 07_꿈꾸는_야구_소녀와_봄날_풍경.png | 야구 소녀 |
| avatar-08 | 08_꿈결_같은_봄_시골_소녀.png | 봄 시골 소녀 |
| avatar-09 | 대화에 첨부된 삽살개 그림 (이미 투명 배경) | 삽살개 — 네 발 강아지라 키를 62%로 그려요 (`scale`) |

| avatar-10 | 대화에 첨부된 말티즈 그림 2장 (앉기·달리기, 둘 다 목걸이) | 말티즈 — `public/avatars/maltese/{idle,run,sleep}.webp`, 걷기·산책하자=run, 잠=sleep, 나머지=idle |

| avatar-11 | 대화에 첨부된 도베르만 그림 3장 (앉기·손 인사·달리기, 목걸이) | 도베르만 — `public/avatars/doberman/{idle,wave,run,sleep}.webp` (자는 그림은 바닥에 닿도록 아래로 맞춤) |

### 삽살개 자세 (`sapsal_without_collar.zip`, `sapsal_with_collar.zip`)
`public/avatars/sapsal/{plain|collar}-{idle|wave|sleep|run|tilt|bow}.webp` — 12장을 모두 같은 틀(1254×1240)로 잘라 자세가 바뀌어도 크기가 그대로예요.
기본=idle, 걷기=run, 인사=wave, 미소·하트=tilt(고개 갸웃), 산책하자=bow(놀자 자세), 30초 쉬면 sleep. 산책 중에는 collar(목줄) 버전.

TODO(owner): 아바타 최종 이름 확정 · 오려 낸 가장자리 확인(특히 03번 발밑 풀 한 줌이 남아 있어요)

## 더포 북릿 (`THE_FOUR_4images.zip`)
| 웹 파일 | 원본 | 비고 |
|---|---|---|
| `the-four/cover-front.webp` | 01_front_cover.png | 앞표지 단독 |
| `the-four/page-1.webp`, `page-2.webp` | 02_pages_1-2.png | 펼침면을 가운데에서 반으로 나눔 |
| `the-four/page-3.webp`, `page-4.webp` | 03_pages_3-4.png | 〃 |
| `the-four/cover-back.webp` | 04_back_cover.png | 뒷표지 단독 |

본문 글(접근성용 "글로 읽기")은 이미지의 글을 그대로 옮겨 `src/data/theFour.js`에 넣었어요.
TODO(owner): 옮겨 적은 글자 한 번 확인 · 더포 원문/이미지 사용 권한 확인

## 더포 배경 (`thefour_portrait_backgrounds.zip`)
| 웹 파일 | 원본 | 쓰임 |
|---|---|---|
| `bg/four-1.webp` | 01_pink_cathedral_garden.png | 더포 목록 머리 · 이야기 01 |
| `bg/four-2.webp` | 02_blue_cathedral.png | 이야기 02 |
| `bg/four-3.webp` | 03_golden_cathedral.png | 이야기 03 · 북릿 뷰어 뒤 |
| `bg/four-4.webp` | 04_green_conservatory.png | 이야기 04 |

## 효과음
`public/sfx/title.mp3` — 첫 화면 로고 노래 (sparkle_title_holy)
`public/sfx/bgm.mp3` — 배경 음악 「쉴 만한 물가로」 (128kbps로 다시 저장, 반복 재생)
`public/voice/*.m4a` — 더포 낭독 (앞표지, 1·2·3쪽). 원본 음성 001=앞표지, 003=1쪽, 001(1)=2쪽, 001(3)=3쪽 (001(2)는 3쪽 다시 녹음 전 버전이라 안 씀). TODO(owner): 4쪽·뒷표지 녹음
`public/sfx/dog-*.mp3` — 삽살개 소리 (음량 맞춤): letswalk=01_idle(산책하자), wave=02_puppy_mungmung(앞발 인사), sleep=03_sleep(잠들 때), letswalk3=06_play_bow(30초 안에 산책하자 세 번째)
`public/sfx/bgm2.mp3` — 배경 음악 2번 「예수 사랑하심은」 자장가 연주 (jesus_loves_me_lullaby_instrumental, 1번 곡과 음량 맞춤). 배경 음악은 1번 → 2번 → 처음으로 반복
`public/sfx/fire.mp3` — 안방 벽난로를 누를 때 장작 타는 소리 (음량 키우고 끝을 부드럽게)
`public/sfx/stream.mp3` — 산책길 시냇물을 누를 때 나는 소리 (작게 녹음돼 있어 음량을 키우고 앞뒤를 부드럽게)
`public/sfx/cat-*.mp3` — 새벽빛 우리집(pocket-chapel)에서 쓰던 고양이 소리 그대로.

## 아직 없는 것
- 별사이 로고 (지금은 글자 로고 `✧ 별사이`)
- (없음)
