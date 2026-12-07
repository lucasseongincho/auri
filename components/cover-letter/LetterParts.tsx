'use client'

// Shared pieces of the cover letter template, used by the generator
// (/dashboard/cover-letter) and the saved-letter page (/dashboard/cover-letter/[id]):
//
//   1. Header      — sender contact info, date, employer info
//   2. Salutation  — "Dear {name}," or "Dear Hiring Manager,"
//   3–4. Opening and body paragraphs (written by the model)
//   5. Closing paragraph + "Sincerely," and the typed name
//
// LetterHeader renders 1–2; each page renders the paragraphs and sign-off.
// buildLetterText produces the same letter as plain text for Copy.

import type { CSSProperties } from 'react'
import type { PersonalInfo, CoverLetterRecipient } from '@/types'

// ── Page style ────────────────────────────────────────────────────────────────
// Plain business-letter look, like a Word / Google Docs export: one font, one
// size, black, regular weight, 1-inch margins, a blank line between blocks.
// Arimo is metric-compatible with Arial and is inlined into PDF exports by
// lib/pdf.ts (the PDF server has no Arial); on screen Arial is used.

export const LETTER_W = 816   // 8.5in at 96dpi
export const LETTER_H = 1056  // 11in at 96dpi
const LETTER_MARGIN = 96      // 1in

export const LETTER_PAGE_STYLE: CSSProperties = {
  fontFamily: 'Arimo, Arial, Helvetica, sans-serif',
  fontSize: '11pt',
  fontWeight: 400,
  lineHeight: 1.15,
  color: '#000000',
  background: '#FFFFFF',
  padding: `${LETTER_MARGIN}px`,
  width: `${LETTER_W}px`,
  minHeight: `${LETTER_H}px`,
  boxSizing: 'border-box',
}

/** One blank line between blocks, as in a typed letter. */
export const LETTER_BLOCK_GAP = '1.15em'

// ── Sender / recipient ────────────────────────────────────────────────────────

export interface LetterSender {
  name: string
  phone: string
  email: string
  /** LinkedIn URL, or a portfolio / personal site when there is no LinkedIn */
  link: string
}

export function senderFromProfile(personal: PersonalInfo | undefined): LetterSender {
  return {
    name: personal?.name ?? '',
    phone: personal?.phone ?? '',
    email: personal?.email ?? '',
    link: personal?.linkedin_url || personal?.website || personal?.github || '',
  }
}

/**
 * US numbers as 1-AAA-BBB-CCCC: "6084735494", "16084735494", "(608) 473-5494"
 * and "+1 608.473.5494" all become "1-608-473-5494". Anything else (other
 * country codes, extensions, short numbers) is shown as entered.
 */
export function formatPhone(raw: string): string {
  const trimmed = raw.trim()
  const digits = trimmed.replace(/\D/g, '')
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  if (national.length !== 10 || /[a-z]/i.test(trimmed)) return trimmed
  return `1-${national.slice(0, 3)}-${national.slice(3, 6)}-${national.slice(6)}`
}

/** "https://www.linkedin.com/in/jane/" → "linkedin.com/in/jane" */
function displayLink(url: string): string {
  return url.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '')
}

export function letterDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

export function salutationFor(recipientName: string | undefined): string {
  const name = recipientName?.trim()
  return name ? `Dear ${name},` : 'Dear Hiring Manager,'
}

/** Name, phone, email, link — one per line, empty ones skipped. */
function senderLines(sender: LetterSender, placeholderName: string): string[] {
  return [
    sender.name.trim() || placeholderName,
    formatPhone(sender.phone),
    sender.email.trim(),
    sender.link ? displayLink(sender.link) : '',
  ].filter(Boolean)
}

function recipientLines(company: string, recipient: CoverLetterRecipient | undefined): string[] {
  return [recipient?.name, recipient?.title, company, recipient?.location]
    .map((s) => s?.trim() ?? '')
    .filter(Boolean)
}

// ── Header ────────────────────────────────────────────────────────────────────

interface LetterHeaderProps {
  sender: LetterSender
  company: string
  recipient?: CoverLetterRecipient
  placeholderName: string
}

export function LetterHeader({ sender, company, recipient, placeholderName }: LetterHeaderProps) {
  const block: CSSProperties = { margin: `0 0 ${LETTER_BLOCK_GAP} 0` }
  const lines = (items: string[]) => items.map((line, i) => <p key={i} style={{ margin: 0 }}>{line}</p>)
  return (
    <>
      {/* 1. Header — contact info, date, employer info */}
      <div style={block}>{lines(senderLines(sender, placeholderName))}</div>
      <p style={block}>{letterDate()}</p>
      <div style={block}>{lines(recipientLines(company, recipient))}</div>

      {/* 2. Salutation */}
      <p style={block}>{salutationFor(recipient?.name)}</p>
    </>
  )
}

// ── Plain text (Copy) ─────────────────────────────────────────────────────────

/** The whole letter as plain text, in template order, for Copy. */
export function buildLetterText(args: {
  sender: LetterSender
  company: string
  recipient?: CoverLetterRecipient
  paragraphs: string[]
  signerName?: string
}): string {
  const { sender, company, recipient, paragraphs } = args
  const signer = (args.signerName ?? sender.name).trim()
  const blocks = [
    senderLines(sender, '').join('\n'),
    letterDate(),
    recipientLines(company, recipient).join('\n'),
    salutationFor(recipient?.name),
    ...paragraphs.map((p) => p.trim()).filter(Boolean),
    ['Sincerely,', signer].filter(Boolean).join('\n'),
  ]
  return blocks.filter(Boolean).join('\n\n')
}
