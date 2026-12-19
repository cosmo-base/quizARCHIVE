import { test } from 'node:test'
import assert from 'node:assert/strict'
import { submissionLimits, validateSubmission, type SubmissionInput } from '../lib/submission'

const ok = (): SubmissionInput => ({
  text: '太陽系で最も大きい惑星はどれ？',
  choices: ['木星', '土星', '海王星'],
  correctIndex: 0,
  explanation: '木星の赤道半径は約7万1千km で、太陽系の惑星で最大です。',
  references: ['https://example.org/jupiter'],
  fieldId: 'astronomy',
  difficulty: '',
})

test('全部そろっていれば誤りなし', () => {
  assert.deepEqual(validateSubmission(ok(), true), {})
})

test('同意がないと送れない', () => {
  assert.ok(validateSubmission(ok(), false).agree)
})

test('空欄・正解なし・分野なしを見つける', () => {
  const e = validateSubmission({ ...ok(), text: ' ', choices: ['木星', '', '海王星'], correctIndex: null, explanation: '', fieldId: '' }, true)
  assert.deepEqual(Object.keys(e).sort(), ['choices', 'correct', 'explanation', 'fieldId', 'text'])
})

test('全角・半角や空白だけ違う選択肢は同じとみなす', () => {
  assert.ok(validateSubmission({ ...ok(), choices: ['ＡＢＣ', 'a b c', '海王星'] }, true).choices)
})

test('参考文献は http(s) の URL を1〜3つ', () => {
  assert.ok(validateSubmission({ ...ok(), references: [''] }, true).references)
  assert.ok(validateSubmission({ ...ok(), references: ['example.org'] }, true).references)
  assert.ok(validateSubmission({ ...ok(), references: ['javascript:alert(1)'] }, true).references)
  assert.ok(validateSubmission({ ...ok(), references: Array(submissionLimits.references + 1).fill('https://a.jp/x') }, true).references)
  assert.deepEqual(validateSubmission({ ...ok(), references: ['https://a.jp/x', ''] }, true), {})
})

test('文字数の上限', () => {
  assert.ok(validateSubmission({ ...ok(), text: 'あ'.repeat(submissionLimits.text + 1) }, true).text)
  assert.ok(validateSubmission({ ...ok(), explanation: 'あ'.repeat(submissionLimits.explanation + 1) }, true).explanation)
})
