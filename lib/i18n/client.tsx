'use client'

// AURI's UI is English-only. t() is kept as a pass-through so existing call
// sites keep working; it only fills {placeholders} in the English text.

type Vars = Record<string, string | number>
type Translate = (text: string, vars?: Vars) => string

export type Locale = 'en'

function translate(text: string, vars?: Vars): string {
  let out = text
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v))
  }
  return out
}

const value: { locale: Locale; t: Translate } = { locale: 'en', t: translate }

export function useLocale() {
  return value
}

export function useT(): Translate {
  return translate
}
