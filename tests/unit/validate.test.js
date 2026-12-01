import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkChat, checkNickname, validPos } from '../../src/lib/validate.js'
import { ROOMS, walkable } from '../../src/data/rooms.js'
import { BOOK_PAGES, CONTENT } from '../../src/data/theFour.js'
import { AVATARS } from '../../src/data/avatars.js'

test('닉네임 길이·기호·금지어', () => {
  assert.equal(checkNickname('별').ok, false)
  assert.equal(checkNickname('  별빛  ').value, '별빛')
  assert.equal(checkNickname('가'.repeat(13)).ok, false)
  assert.equal(checkNickname('<script>').ok, false)
  assert.equal(checkNickname('운영자입니다').ok, false)
  assert.equal(checkNickname('a​b').value, 'ab')
})

test('채팅 120자, 빈 메시지, HTML은 글자 그대로', () => {
  assert.equal(checkChat('   ').ok, false)
  assert.equal(checkChat('가'.repeat(121)).ok, false)
  assert.equal(checkChat('가'.repeat(120)).ok, true)
  assert.equal(checkChat('<img src=x onerror=alert(1)>').value, '<img src=x onerror=alert(1)>')
})

test('받은 좌표 검증', () => {
  assert.equal(validPos({ x: 0.5, y: 0.5 }), true)
  for (const bad of [null, { x: NaN, y: 0 }, { x: 2, y: 0 }, { x: '0.1', y: 0.1 }, { x: 0.1 }]) assert.equal(validPos(bad), false)
})

test('걸을 수 있는 곳: 바닥 안, 가구 밖', () => {
  for (const r of ROOMS) {
    for (let i = 0; i < 500; i++) {
      const p = walkable(r, { x: Math.random() * 1.2 - 0.1, y: Math.random() * 1.2 - 0.1 })
      assert.ok(p.x >= r.floor.x0 && p.x <= r.floor.x1 && p.y >= r.floor.y0 && p.y <= r.floor.y1, `${r.id} 바닥 밖 ${JSON.stringify(p)}`)
      for (const b of r.blocks) assert.ok(!(p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1), `${r.id} 가구 안 ${JSON.stringify(p)}`)
    }
    assert.ok(r.spots.find((s) => s.main), `${r.id} 대표 물건`)
  }
})

test('더포: 앞표지 → 내지 → 뒷표지, 공개 승인된 것만', () => {
  assert.equal(BOOK_PAGES[0].type, 'front-cover')
  assert.equal(BOOK_PAGES.at(-1).type, 'back-cover')
  assert.equal(BOOK_PAGES.filter((p) => p.type === 'interior').length, 4)
  assert.ok(BOOK_PAGES.every((p) => p.altText && p.accessibleText))
  assert.equal(CONTENT.length, 5)
  assert.ok(AVATARS.length === 11 && ["삽살개", "말티즈", "도베르만"].every((n) => AVATARS.some((a) => a.name === n && a.dog)))
  assert.ok(CONTENT.every((c) => c.status === 'published' && c.rightsCleared))
})
