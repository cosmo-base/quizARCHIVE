/**
 * 選択肢を出す順番。正解の位置が A・B に偏らないよう、並びを入れ替えて出す。
 * - 同じ key なら同じ並び（同じ回の中では、再読み込み・途中から再開・結果の画面でも同じ並びにするため）
 * - 選択肢が全部「数（＋同じ単位）」のとき（例：約50倍／約109倍／約202倍）は、入れ替えずに小さい順に並べる
 * 並べ替えるのは表示だけ。保存・採点はもとの選択肢の ID（A〜C）で行う。表示の記号は並んだ順に A・B・C と振り直す
 */

/** 文字列から 32 ビットの種（FNV-1a） */
function seedOf(key: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** 種から 0〜1 の乱数を順に出す（mulberry32） */
function random(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 「約109倍」「2028年」「第22回」のような数の選択肢なら { 前, 値, 後 }。違えば null */
function numberParts(text: string): { pre: string; value: number; post: string } | null {
  const s = text.normalize('NFKC').trim()
  const m = s.match(/^([^\d]*?)(\d[\d,]*(?:\.\d+)?)(.*)$/)
  if (!m) return null
  const value = Number(m[2].replace(/,/g, ''))
  if (!Number.isFinite(value)) return null
  // 前に付けてよいのは「約」「およそ」「第」などの短いことばだけ。後ろに別の数が続くもの（10月31日 など）は数の選択肢とみなさない
  if (m[1].length > 3 || /\d/.test(m[3])) return null
  return { pre: m[1].replace(/^(約|およそ)/, ''), value, post: m[3].trim() }
}

/** 全部が同じ前後のことばの数なら、小さい順の並び。違えば null */
function numericOrder<T extends { text: string }>(choices: T[]): T[] | null {
  if (choices.length < 2) return null
  const parts = choices.map((c) => numberParts(c.text))
  if (parts.some((p) => !p)) return null
  const p0 = parts[0]!
  if (parts.some((p) => p!.pre !== p0.pre || p!.post !== p0.post)) return null
  return choices.map((c, i) => ({ c, v: parts[i]!.value, i })).sort((a, b) => a.v - b.v || a.i - b.i).map((x) => x.c)
}

/** 選択肢を出す順に並べる（もとの配列は変えない） */
export function orderChoices<T extends { id: string; text: string }>(choices: T[], key: string): T[] {
  const numeric = numericOrder(choices)
  if (numeric) return numeric
  const out = choices.slice()
  const rand = random(seedOf(key))
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
