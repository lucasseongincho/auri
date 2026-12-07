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

import type { PersonalInfo, CoverLetterRecipient } from '@/types'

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

function contactLine(sender: LetterSender): string {
  return [sender.phone, sender.email, sender.link ? displayLink(sender.link) : '']
    .map((s) => s.trim())
    .filter(Boolean)
    .join('  ·  ')
}

function recipientLines(company: string, recipient: CoverLetterRecipient | undefined): string[] {
  return [recipient?.name, recipient?.title, company, recipient?.location]
    .map((s) => s?.trim() ?? '')
    .filter(Boolean)
}

interface LetterHeaderProps {
  sender: LetterSender
  company: string
  recipient?: CoverLetterRecipient
  placeholderName: string
}

export function LetterHeader({ sender, company, recipient, placeholderName }: LetterHeaderProps) {
  const contact = contactLine(sender)
  return (
    <>
      {/* 1. Header — your contact info */}
      <div style={{ marginBottom: '24px' }}>
        <p style={{ fontFamily: 'Arial, sans-serif', fontWeight: 700, fontSize: '13pt', margin: '0 0 4px 0' }}>
          {sender.name || placeholderName}
        </p>
        {contact && (
          <p style={{ fontFamily: 'Arial, sans-serif', fontSize: '9.5pt', color: '#555', margin: 0 }}>
            {contact}
          </p>
        )}
      </div>

      {/* Date */}
      <p style={{ fontFamily: 'Arial, sans-serif', fontSize: '10pt', color: '#444', marginBottom: '20px' }}>
        {letterDate()}
      </p>

      {/* Employer info */}
      <div style={{ marginBottom: '24px' }}>
        {recipientLines(company, recipient).map((line, i) => (
          <p key={i} style={{ margin: '0 0 2px 0', fontWeight: i === 0 && recipient?.name?.trim() ? 600 : 400 }}>
            {line}
          </p>
        ))}
      </div>

      {/* 2. Salutation */}
      <p style={{ marginBottom: '16px', fontWeight: 500 }}>{salutationFor(recipient?.name)}</p>
    </>
  )
}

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
    [sender.name, contactLine(sender)].filter(Boolean).join('\n'),
    letterDate(),
    recipientLines(company, recipient).join('\n'),
    salutationFor(recipient?.name),
    ...paragraphs.map((p) => p.trim()).filter(Boolean),
    ['Sincerely,', signer].filter(Boolean).join('\n'),
  ]
  return blocks.filter(Boolean).join('\n\n')
}
