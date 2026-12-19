import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orderChoices } from '../lib/choice-order'

const abc = [
  { id: 'A', text: '地球の自転軸のほぼ延長線上にあるため' },
  { id: 'B', text: '他のどの星よりも遠くにあるため' },
  { id: 'C', text: '宇宙空間で静止している星だから' },
]

test('同じ key なら同じ並び、もとの配列は変えない', () => {
  const a = orderChoices(abc, 'att-1:Q-0621')
  const b = orderChoices(abc, 'att-1:Q-0621')
  assert.deepEqual(a.map((c) => c.id), b.map((c) => c.id))
  assert.deepEqual(abc.map((c) => c.id), ['A', 'B', 'C'])
  assert.deepEqual([...a].map((c) => c.id).sort(), ['A', 'B', 'C'])
})

test('正解の位置が A・B・C にほぼ均等に散る（3000 回で各 1/3 ±3%）', () => {
  const pos = [0, 0, 0]
  for (let i = 0; i < 3000; i++) pos[orderChoices(abc, `att-${i}:Q-0001`).findIndex((c) => c.id === 'C')]++
  for (const n of pos) assert.ok(Math.abs(n / 3000 - 1 / 3) < 0.03, JSON.stringify(pos))
})

test('2択の問題も入れ替える', () => {
  const two = abc.slice(0, 2)
  const firsts = new Set(Array.from({ length: 50 }, (_, i) => orderChoices(two, `k${i}`)[0].id))
  assert.deepEqual([...firsts].sort(), ['A', 'B'])
})

test('全部が同じ単位の数なら、入れ替えずに小さい順', () => {
  const nums = [
    { id: 'A', text: '約202倍' },
    { id: 'B', text: '約53倍' },
    { id: 'C', text: '約109倍' },
  ]
  for (const k of ['x', 'y', 'z']) assert.deepEqual(orderChoices(nums, k).map((c) => c.text), ['約53倍', '約109倍', '約202倍'])
  const years = [
    { id: 'A', text: '2030年' },
    { id: 'B', text: '2027年' },
    { id: 'C', text: '2028年' },
  ]
  assert.deepEqual(orderChoices(years, 'k').map((c) => c.text), ['2027年', '2028年', '2030年'])
  const nth = [
    { id: 'A', text: '第32回' },
    { id: 'B', text: '第12回' },
    { id: 'C', text: '第22回' },
  ]
  assert.deepEqual(orderChoices(nth, 'k').map((c) => c.text), ['第12回', '第22回', '第32回'])
})

test('単位が違う・日付・ことばが混じるなら数とみなさず入れ替える', () => {
  const mixed = [
    { id: 'A', text: '約400km' },
    { id: 'B', text: '約4,000km' },
    { id: 'C', text: '約36,000m' },
  ]
  const dates = [
    { id: 'A', text: '10月31日' },
    { id: 'B', text: '11月7日' },
    { id: 'C', text: '11月14日' },
  ]
  const words = [
    { id: 'A', text: '2026年まで' },
    { id: 'B', text: '2030年まで' },
    { id: 'C', text: 'まだ決まっていない' },
  ]
  for (const set of [mixed, dates, words]) {
    const seen = new Set(Array.from({ length: 30 }, (_, i) => orderChoices(set, `k${i}`).map((c) => c.id).join('')))
    assert.ok(seen.size > 1, JSON.stringify(set))
  }
})
