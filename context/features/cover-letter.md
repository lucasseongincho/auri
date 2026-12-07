# Cover Letter Feature

## Feature 8 — Cover Letter Generator
- Pulls experience from Career Profile automatically
- Generates a 280–300 word letter (paragraphs only) in the AURI template below
- Word count is enforced in code, not just the prompt: lib/coverLetter.ts →
  generateLetter() counts the words and sends out-of-range letters back for up
  to 3 revisions with the exact number of words to add or cut
  (buildCoverLetterLengthFixPrompt). The route returns the finished letter as
  JSON in one piece (generate mode no longer streams; the page only showed a
  loading state anyway). Assist mode still streams.
- Word count progress bar in the result panel
- Paragraph-level inline editing (EditableParagraph component)
- Save button in page header (amber/F59E0B color scheme)
- Prompts: see lib/prompts.ts → buildCoverLetterPrompt()
- Header and sign-off rendering: components/cover-letter/LetterParts.tsx
  (shared by the generator and the saved-letter page; also builds the
  plain text that Copy puts on the clipboard)

### Template
1. Header — contact info (full name, phone, email, LinkedIn URL or portfolio link
   from the Career Profile), the date, and employer info (hiring manager name and
   title, company name, company city/state). Rendered by the page, not the model.
2. Salutation — "Dear {hiring manager}," or "Dear Hiring Manager," (never
   "To Whom It May Concern"). Rendered by the page.
3. Opening paragraph (hook & purpose) — the exact role, where it was found or who
   referred the applicant, and briefly why the role and company appeal.
4. Body, 1–2 paragraphs (fit & proof) — skills and experience tied to the job
   description with concrete examples and metrics; not a resume recap.
5. Closing paragraph & sign-off — renewed interest and how the applicant can
   contribute, thanks, an invitation to interview; then "Sincerely," and the
   typed name (sign-off rendered by the page).

Page style (LETTER_PAGE_STYLE in LetterParts.tsx): plain business letter like a
Word/Google Docs export — Arimo/Arial 11pt, black, regular weight only (no bold,
no grey), line height 1.15, 1-inch margins, a blank line between blocks, contact
info one item per line. US phone numbers are shown as 1-AAA-BBB-CCCC
(formatPhone); other numbers as entered. PDF export (lib/pdf.ts) unscales the
preview and forces a white page background.

Form inputs for the header and opening: hiring manager name and title, company
city/state, and "where you found the role or who referred you" (all optional).
Saved letters store the employer info as `recipient` on SavedCoverLetter.

## Saved Cover Letters
- Route: /dashboard/cover-letter/saved — lists all saved letters
- Route: /dashboard/cover-letter/[id] — detail page with inline editing
- Guest support: saves to localStorage, migrates to Firestore on sign-in
- Edit mode: paragraph editing with add/delete rows, Save button in header
- No AI Rewrite feature — was removed

## Color Scheme
- Cover letter feature uses amber accent: #F59E0B / #D97706
- All cover letter UI elements use amber, not indigo

## Current Status
- [x] Generator built and deployed
- [x] Saved letters with inline editing
- [x] Guest localStorage support
- [x] AI Rewrite removed
