// 더포(THE FOUR) 콘텐츠 매니페스트 — 단일 출처
// voice: 낭독 녹음 (public/voice/). 녹음이 없는 쪽은 비워 두면 재생 버튼이 안 보여요. TODO(owner): 4쪽·뒷표지 녹음
// 본문(accessibleText)은 제공된 북릿 이미지의 글을 한 글자도 바꾸지 않고 옮겨 적은 것이에요.
// 새 콘텐츠를 넣을 때는 status: 'published', rightsCleared: true 인 것만 화면에 나와요.

export const BOOK_PAGES = [
  {
    id: 'cover-front', type: 'front-cover', image: 'the-four/cover-front.webp', voice: 'voice/cover-front.m4a',
    altText: 'THE FOUR 앞표지. 하트, 나누기, 십자가, 물음표 네 개의 기호 아래 “당신에게도 이어지는 오래된 사랑 이야기”',
    accessibleText: 'THE FOUR\n당신에게도 이어지는\n오래된 사랑 이야기',
  },
  {
    id: 'page-1', type: 'interior', image: 'the-four/page-1.webp', symbol: '♥', voice: 'voice/page-1.m4a',
    title: '하나님은 당신을 사랑하십니다',
    altText: '1쪽. 하트 기호와 “하나님은 당신을 사랑하십니다”, 햇살 비치는 들길 그림',
    accessibleText:
      '하나님은 조건없이 당신을 사랑하십니다.\n그분은 당신을 잘 알고 계시며,\n당신과 친밀해지기를 원하십니다.\n그분은 당신에게 죽음을 초월하는\n충만한 삶을 제공하십니다.',
    refs: '창세기 1:27, 요한복음 3:16',
  },
  {
    id: 'page-2', type: 'interior', image: 'the-four/page-2.webp', symbol: '÷', voice: 'voice/page-2.m4a',
    title: '사람은 하나님과 나누어졌습니다',
    altText: '2쪽. 나누기 기호와 “사람은 하나님과 나누어졌습니다”, 갈라진 절벽 그림',
    accessibleText:
      '우리는 하나님과 나누어져 있기에 그 사랑을\n모른 채 살아갑니다. 하나님을 신뢰하지 않으며\n자신에게 그분이 필요하다는 사실조차 깨닫지\n못합니다. 성경은 이것이 죄 때문이라고 말합니다.\n죄는 우리를 하나님과 그분이 준비해 놓으신\n삶으로부터 영원히 분리합니다.',
    refs: '로마서 3:23, 로마서 6:23, 이사야 59:2',
  },
  {
    id: 'page-3', type: 'interior', image: 'the-four/page-3.webp', symbol: '✝', voice: 'voice/page-3.m4a',
    title: '예수님은 우리에게 모든 것을 주셨습니다',
    altText: '3쪽. 십자가 기호와 “예수님은 우리에게 모든 것을 주셨습니다”, 언덕 위 십자가 그림',
    accessibleText:
      '우리의 힘으로 죄의 문제를 해결할 수 없어\n괴로워할 때, 하나님도 함께 아파하셨습니다.\n하나님은 우리와 나누어진 관계를 회복하기 위해\n자신의 하나뿐인 아들 예수님을 이 세상에 보내주셨습니다.\n죄의 대가는 죽음이기에, 아무 죄 없는 예수님이\n우리를 대신하여 십자가에서 죽으심으로 그 값을\n치르셨습니다. 또한 죄를 이기고 다시 살아나셔서\n우리를 죄로부터 자유롭게 하셨습니다.',
    refs: '베드로전서 3:18, 고린도전서 15:3-8, 로마서 5:8',
  },
  {
    id: 'page-4', type: 'interior', image: 'the-four/page-4.webp', symbol: '?',
    title: '당신은 어떻게 하시겠습니까?',
    altText: '4쪽. 물음표 기호와 “당신은 어떻게 하시겠습니까?”, 빛이 비치는 열린 문 그림',
    accessibleText:
      '예수님을 믿는다는 것은 그분이 주님이심을 믿고\n고백하며, 내 삶을 그분께 맡기는 것입니다.\n예수님은 사람과 하나님 사이의 관계를 회복하셨고,\n우리는 믿음으로 그 선물을 받아들일 수 있습니다.\n\n오늘, 예수님을 신뢰하시겠습니까?',
    refs: '로마서 10:9-10, 요한복음 1:12, 요한계시록 3:20, 에베소서 2:8-9',
  },
  {
    id: 'cover-back', type: 'back-cover', image: 'the-four/cover-back.webp',
    altText: 'THE FOUR 뒷표지. “그리고, 그 사랑의 이야기는 당신에게도 이어집니다!”',
    accessibleText: '그리고, 그 사랑의 이야기는\n당신에게도 이어집니다!',
  },
]
export const pageById = (id) => BOOK_PAGES.find((p) => p.id === id)

const ALL_CONTENT = [
  {
    id: 'book', slug: 'book', type: 'book', order: 0, status: 'published', rightsCleared: true,
    title: '더포 : THE FOUR',
    description: '당신에게도 이어지는 오래된 사랑 이야기 — 앞표지부터 뒷표지까지 한 권으로 읽어요.',
    thumbnail: 'the-four/cover-front.webp',
    bookPageIds: BOOK_PAGES.map((p) => p.id),
  },
  ...[1, 2, 3, 4].map((n) => {
    const p = pageById('page-' + n)
    return {
      id: 'story-' + n, slug: String(n), type: 'message', order: n, status: 'published', rightsCleared: true,
      title: p.title, symbol: p.symbol, pageId: p.id, thumbnail: p.image,
      background: `bg/four-${n}.webp`,
      description: p.accessibleText.split('\n')[0],
    }
  }),
]

// 공개 승인된 것만
export const CONTENT = ALL_CONTENT.filter((c) => c.status === 'published' && c.rightsCleared).sort((a, b) => a.order - b.order)
export const contentBySlug = (slug) => CONTENT.find((c) => c.slug === slug)

export const THE_FOUR_INTRO = {
  title: '사랑의 이야기',
  lead: '당신에게도 이어지는 오래된 사랑 이야기.',
  body: '기독교의 복음에 담긴 네 가지 메시지를 소개합니다. 궁금한 만큼, 당신의 속도로 읽어보세요.',
}
