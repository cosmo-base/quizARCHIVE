import type { Level } from './types'

/**
 * 問題の公募（投稿フォーム）の入力の決まり。サイトの入力チェックと GAS の確認で同じ値を使う（docs/api.md）。
 * 数はサイトの入力欄の上限。GAS 側でも同じ上限で確かめる。
 */
export const submissionLimits = {
  text: 300,
  choice: 80,
  explanation: 1500,
  referenceUrl: 500,
  references: 3,
}

export interface SubmissionInput {
  text: string
  choices: [string, string, string]
  /** 正解の選択肢（0〜2） */
  correctIndex: number | null
  explanation: string
  references: string[]
  fieldId: string
  /** 想定難易度（任意） */
  difficulty: Level | ''
}

export type SubmissionField = 'text' | 'choices' | 'correct' | 'explanation' | 'references' | 'fieldId' | 'agree'

const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+$/

/** 全角・半角と空白の違いをそろえる（選択肢が同じかどうかの確認用） */
function same(s: string) {
  return s.normalize('NFKC').replace(/\s+/g, '').toLowerCase()
}

/** 入力の誤り（欄ごとの文言）。空なら送れる */
export function validateSubmission(input: SubmissionInput, agreed: boolean): Partial<Record<SubmissionField, string>> {
  const e: Partial<Record<SubmissionField, string>> = {}
  const L = submissionLimits
  if (!input.text.trim()) e.text = '問題文を入力してください。'
  else if (input.text.trim().length > L.text) e.text = `問題文は${L.text}文字以内にしてください。`

  const choices = input.choices.map((c) => c.trim())
  if (choices.some((c) => !c)) e.choices = '選択肢を3つとも入力してください。'
  else if (choices.some((c) => c.length > L.choice)) e.choices = `選択肢は1つ${L.choice}文字以内にしてください。`
  else if (new Set(choices.map(same)).size < 3) e.choices = '同じ選択肢があります。3つとも違う内容にしてください。'

  if (input.correctIndex === null || input.correctIndex < 0 || input.correctIndex > 2) e.correct = '正解の選択肢を選んでください。'

  if (!input.explanation.trim()) e.explanation = '解説を入力してください。'
  else if (input.explanation.trim().length > L.explanation) e.explanation = `解説は${L.explanation}文字以内にしてください。`

  const refs = input.references.map((r) => r.trim()).filter(Boolean)
  if (refs.length === 0) e.references = '参考にしたページの URL を1つ以上入力してください。'
  else if (refs.length > L.references) e.references = `参考文献は${L.references}つまでです。`
  else if (refs.some((r) => r.length > L.referenceUrl || !URL_RE.test(r))) e.references = 'URL は https:// から始まる形で入力してください。'

  if (!input.fieldId) e.fieldId = '分野を選んでください。'
  if (!agreed) e.agree = '投稿の前に、内容の扱いへの同意が必要です。'
  return e
}
