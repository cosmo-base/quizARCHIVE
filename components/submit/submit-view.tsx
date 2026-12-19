'use client'

import { useRef, useState } from 'react'
import { CheckCircle2, Loader2, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PageContainer, PageHeading, SurfaceCard } from '@/components/shell/page'
import { api, newRequestId } from '@/lib/api/client'
import { ApiError } from '@/lib/api/types'
import { fields } from '@/lib/fields'
import { levelLabel, levels } from '@/lib/labels'
import { submissionLimits, validateSubmission, type SubmissionField, type SubmissionInput } from '@/lib/submission'
import { cn } from '@/lib/utils'

type Phase = 'form' | 'sending' | 'done'

const LETTERS = ['A', 'B', 'C'] as const

const empty = (): SubmissionInput => ({ text: '', choices: ['', '', ''], correctIndex: null, explanation: '', references: [''], fieldId: '', difficulty: '' })

const chip = (on: boolean) =>
  cn(
    'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
    on && 'border-primary bg-primary/5',
  )

function Label({ htmlFor, children, optional }: { htmlFor?: string; children: React.ReactNode; optional?: boolean }) {
  const Tag = htmlFor ? 'label' : 'span'
  return (
    <Tag htmlFor={htmlFor} className="text-sm font-bold">
      {children}
      {optional ? <span className="ml-1 font-normal text-muted-foreground">任意</span> : <span className="ml-1 text-destructive">必須</span>}
    </Tag>
  )
}

function ErrorText({ id, children }: { id: string; children?: string }) {
  if (!children) return null
  return (
    <p id={id} className="text-sm text-destructive">
      {children}
    </p>
  )
}

function Count({ value, max }: { value: string; max: number }) {
  return <span className={cn('self-end text-xs tabular-nums text-muted-foreground', value.length > max && 'text-destructive')}>{`${value.length}／${max}`}</span>
}

export function SubmitView() {
  const [input, setInput] = useState<SubmissionInput>(empty)
  const [agreed, setAgreed] = useState(false)
  const [website, setWebsite] = useState('')
  const [touched, setTouched] = useState(false)
  const [phase, setPhase] = useState<Phase>('form')
  const [failure, setFailure] = useState<string | null>(null)
  /** 同じ投稿の再送を一度だけ受け付けるための識別子（入力を変えると新しくする） */
  const requestId = useRef<string | null>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  const errors = touched ? validateSubmission(input, agreed) : {}
  const err = (f: SubmissionField) => errors[f]
  const L = submissionLimits

  const update = (patch: Partial<SubmissionInput>) => {
    requestId.current = null
    setInput((cur) => ({ ...cur, ...patch }))
  }
  const setChoice = (i: number, v: string) => update({ choices: input.choices.map((c, j) => (j === i ? v : c)) as SubmissionInput['choices'] })
  const setRef = (i: number, v: string) => update({ references: input.references.map((r, j) => (j === i ? v : r)) })

  const send = async () => {
    setTouched(true)
    if (phase === 'sending') return
    if (Object.keys(validateSubmission(input, agreed)).length > 0) {
      requestAnimationFrame(() => errorRef.current?.focus())
      return
    }
    setPhase('sending')
    setFailure(null)
    try {
      requestId.current ??= newRequestId()
      await api.submissionsCreate({
        text: input.text.trim(),
        choices: input.choices.map((c) => c.trim()) as SubmissionInput['choices'],
        correct: LETTERS[input.correctIndex ?? 0],
        explanation: input.explanation.trim(),
        references: input.references.map((r) => r.trim()).filter(Boolean),
        fieldId: input.fieldId,
        difficulty: input.difficulty,
        website,
        requestId: requestId.current,
      })
      setPhase('done')
      window.scrollTo({ top: 0 })
    } catch (e) {
      setFailure(e instanceof ApiError && (e.code === 'LIMIT' || e.code === 'INVALID') ? e.message : '送信できませんでした。入力内容はそのままです。もう一度お試しください。')
      setPhase('form')
    }
  }

  if (phase === 'done') {
    return (
      <PageContainer narrow>
        <SurfaceCard className="flex flex-col items-center gap-4 py-10 text-center">
          <CheckCircle2 aria-hidden="true" className="size-12 text-success" />
          <h1 className="text-xl font-bold">投稿を受け付けました</h1>
          <p className="max-w-md text-pretty text-muted-foreground">
            ありがとうございます。運営が内容を確認し、採用した問題は表現を整えたうえで過去問に加えます。審査の結果はお知らせしません。
          </p>
          <Button
            variant="outline"
            className="h-11 px-5"
            onClick={() => {
              requestId.current = null
              setInput(empty())
              setAgreed(false)
              setTouched(false)
              setPhase('form')
            }}
          >
            続けて投稿する
          </Button>
        </SurfaceCard>
      </PageContainer>
    )
  }

  const hasErrors = Object.keys(errors).length > 0

  return (
    <PageContainer narrow>
      <PageHeading title="問題を投稿" description="宇宙クイズの問題を募集しています。運営が確認し、採用した問題を過去問に加えます。" />

      <SurfaceCard className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
        <p>・3択で、正解が1つに決まる問題にしてください。</p>
        <p>・解説と、根拠にしたページ（公的機関・論文・報道など）の URL を書いてください。</p>
        <p>・採用するかどうか、どう直すかは運営が決めます。投稿した人の名前は表示しません。</p>
      </SurfaceCard>

      <form
        className="flex flex-col gap-6"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        {touched && hasErrors && (
          <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive outline-none">
            入力に足りないところがあります。赤字の欄を確認してください。
          </div>
        )}

        <SurfaceCard className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Label htmlFor="sub-text">問題文</Label>
            <Textarea
              id="sub-text"
              rows={3}
              value={input.text}
              onChange={(e) => update({ text: e.target.value })}
              aria-invalid={!!err('text') || undefined}
              aria-describedby={err('text') ? 'sub-text-error' : undefined}
              placeholder="例：太陽系で最も大きい惑星はどれ？"
            />
            <Count value={input.text} max={L.text} />
            <ErrorText id="sub-text-error">{err('text')}</ErrorText>
          </div>

          <fieldset className="flex flex-col gap-3" aria-describedby={[err('choices') && 'sub-choices-error', err('correct') && 'sub-correct-error'].filter(Boolean).join(' ') || undefined}>
            <legend className="mb-1 text-sm font-bold">
              選択肢と正解<span className="ml-1 text-destructive">必須</span>
            </legend>
            <p className="text-sm text-muted-foreground">正解の選択肢に印を付けてください。サイトでは選択肢の並びを入れ替えて出します。</p>
            {input.choices.map((c, i) => (
              <div key={i} className="flex items-center gap-3">
                <label className={cn(chip(input.correctIndex === i), 'shrink-0')}>
                  <input type="radio" name="sub-correct" checked={input.correctIndex === i} onChange={() => update({ correctIndex: i })} className="size-4 accent-primary" />
                  <span>正解</span>
                </label>
                <span className="w-4 shrink-0 font-bold" aria-hidden="true">
                  {LETTERS[i]}
                </span>
                <Input
                  aria-label={`選択肢${LETTERS[i]}`}
                  value={c}
                  onChange={(e) => setChoice(i, e.target.value)}
                  maxLength={L.choice + 20}
                  className="h-11"
                  aria-invalid={!!err('choices') || undefined}
                />
              </div>
            ))}
            <ErrorText id="sub-choices-error">{err('choices')}</ErrorText>
            <ErrorText id="sub-correct-error">{err('correct')}</ErrorText>
          </fieldset>

          <div className="flex flex-col gap-2">
            <Label htmlFor="sub-explanation">解説</Label>
            <Textarea
              id="sub-explanation"
              rows={5}
              value={input.explanation}
              onChange={(e) => update({ explanation: e.target.value })}
              aria-invalid={!!err('explanation') || undefined}
              aria-describedby={err('explanation') ? 'sub-explanation-error' : undefined}
              placeholder="なぜその答えになるのか、ほかの選択肢がなぜ違うのか"
            />
            <Count value={input.explanation} max={L.explanation} />
            <ErrorText id="sub-explanation-error">{err('explanation')}</ErrorText>
          </div>

          <fieldset className="flex flex-col gap-3" aria-describedby={err('references') ? 'sub-refs-error' : undefined}>
            <legend className="mb-1 text-sm font-bold">
              参考にしたページの URL<span className="ml-1 text-destructive">必須</span>
            </legend>
            {input.references.map((r, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  type="url"
                  inputMode="url"
                  aria-label={`参考文献の URL ${i + 1}`}
                  value={r}
                  onChange={(e) => setRef(i, e.target.value)}
                  placeholder="https://"
                  className="h-11"
                  aria-invalid={!!err('references') || undefined}
                />
                {input.references.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`URL ${i + 1} を消す`} onClick={() => update({ references: input.references.filter((_, j) => j !== i) })}>
                    <X aria-hidden="true" />
                  </Button>
                )}
              </div>
            ))}
            {input.references.length < L.references && (
              <Button type="button" variant="outline" className="h-11 self-start" onClick={() => update({ references: [...input.references, ''] })}>
                <Plus aria-hidden="true" />
                URL を足す
              </Button>
            )}
            <ErrorText id="sub-refs-error">{err('references')}</ErrorText>
          </fieldset>
        </SurfaceCard>

        <SurfaceCard className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-3" aria-describedby={err('fieldId') ? 'sub-field-error' : undefined}>
            <legend className="mb-1 text-sm font-bold">
              分野<span className="ml-1 text-destructive">必須</span>
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {fields.map((f) => (
                <label key={f.id} className={chip(input.fieldId === f.id)}>
                  <input type="radio" name="sub-field" checked={input.fieldId === f.id} onChange={() => update({ fieldId: f.id })} className="size-4 accent-primary" />
                  {f.name}
                </label>
              ))}
            </div>
            <ErrorText id="sub-field-error">{err('fieldId')}</ErrorText>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-bold">
              想定の難易度<span className="ml-1 font-normal text-muted-foreground">任意</span>
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(['', ...levels] as const).map((lv) => (
                <label key={lv || 'none'} className={chip(input.difficulty === lv)}>
                  <input type="radio" name="sub-difficulty" checked={input.difficulty === lv} onChange={() => update({ difficulty: lv })} className="size-4 accent-primary" />
                  {lv ? levelLabel[lv] : 'わからない'}
                </label>
              ))}
            </div>
          </fieldset>
        </SurfaceCard>

        {/* 人には見えない欄。機械的な送信だけが値を入れる */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Web サイト
            <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <label className={chip(agreed)}>
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="size-4 accent-primary" aria-describedby={err('agree') ? 'sub-agree-error' : undefined} />
            <span>投稿した問題を、運営が表現を直したうえでサイトなどに公開することに同意します。</span>
          </label>
          <ErrorText id="sub-agree-error">{err('agree')}</ErrorText>
        </div>

        {failure && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {failure}
          </p>
        )}

        <Button type="submit" className="h-12 w-full text-base sm:w-auto sm:self-end sm:px-8" disabled={phase === 'sending'}>
          {phase === 'sending' ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
          {phase === 'sending' ? '送信中…' : '投稿する'}
        </Button>
      </form>
    </PageContainer>
  )
}
