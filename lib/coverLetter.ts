// Server-side only — cover letter generation with word-count enforcement.

import { callClaudeJSON } from '@/lib/claude'
import {
  buildCoverLetterLengthFixPrompt,
  countLetterWords,
  isLetterLengthInRange,
  COVER_LETTER_MIN_WORDS,
  COVER_LETTER_MAX_WORDS,
} from '@/lib/prompts'
import type { CoverLetter } from '@/types'

// ── Generate mode: write the letter, then hold it to 280-300 words ──────────
// The model lands within about ±20 words of the target, so the word count is
// checked in code and out-of-range letters get up to three revision passes with
// the exact number of words to add or cut. The page only shows a loading state
// while generating, so returning the finished letter in one piece costs no UX.

const MAX_LENGTH_FIXES = 3

function distanceFromRange(paragraphs: string[]): number {
  const n = countLetterWords(paragraphs)
  if (n < COVER_LETTER_MIN_WORDS) return COVER_LETTER_MIN_WORDS - n
  if (n > COVER_LETTER_MAX_WORDS) return n - COVER_LETTER_MAX_WORDS
  return 0
}

function isParagraphList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every((p) => typeof p === 'string' && p.trim() !== '')
}

function firstSentence(paragraph: string): string {
  const match = paragraph.match(/^.*?[.!?](?=\s|$)/)
  return (match ? match[0] : paragraph).trim()
}

export async function generateLetter(prompt: string, position: string, company: string): Promise<CoverLetter> {
  const { data } = await callClaudeJSON<Partial<CoverLetter>>(prompt, 2500)
  if (!isParagraphList(data.paragraphs)) throw new Error('Cover letter came back without paragraphs')
  let paragraphs = data.paragraphs.map((p) => p.trim())

  for (let i = 0; i < MAX_LENGTH_FIXES && !isLetterLengthInRange(paragraphs); i++) {
    try {
      const fix = await callClaudeJSON<{ paragraphs?: unknown }>(
        buildCoverLetterLengthFixPrompt(paragraphs, position, company),
        2500
      )
      const revised = fix.data.paragraphs
      // Keep the revision only if it keeps the structure and gets closer to range
      if (
        isParagraphList(revised) &&
        revised.length === paragraphs.length &&
        distanceFromRange(revised) < distanceFromRange(paragraphs)
      ) {
        paragraphs = revised.map((p) => p.trim())
      }
    } catch (err) {
      // A failed revision is not fatal — return the best letter we have
      console.warn('[cover-letter] length fix failed:', err instanceof Error ? err.message : err)
      break
    }
  }

  const wordCount = countLetterWords(paragraphs)
  if (!isLetterLengthInRange(paragraphs)) {
    console.warn(`[cover-letter] returned out-of-range letter: ${wordCount} words`)
  }
  return {
    paragraphs,
    cover_letter: paragraphs.join('\n\n'),
    word_count: wordCount,
    opening_hook: firstSentence(paragraphs[0]),
  }
}
