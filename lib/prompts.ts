import type { CareerProfile, TargetJob, SectionAnalysis } from '@/types'

// ============================================================
// PROMPTS — All AI prompts centralized here per CLAUDE.md §15
//
// Design philosophy applied to every prompt:
//   1. ROLE PRIMING: Open with a high-authority persona so Claude
//      adopts the right lens (recruiter, ATS system, etc.) before
//      reasoning about the content.
//   2. EXPLICIT OUTPUT CONTRACT: Always specify the exact JSON
//      shape to avoid hallucinated field names and parsing errors.
//   3. CONSTRAINT-FIRST: Hard constraints (word limits, ATS rules)
//      are stated before the task so they bound generation, not
//      patch it afterward.
//   4. CONTEXT INJECTION: Dynamic values use named placeholders
//      to make substitution explicit and auditable.
// ============================================================

// ── Feature 1 & 5 — Resume Builder / Rewriter ────────────────────────────────

/**
 * Why senior-recruiter persona: Recruiters scan for value, not
 * responsibility lists. This framing pushes Claude toward
 * achievement-oriented rewrites without us having to enumerate
 * every ATS rule in the prompt.
 *
 * Why "200 resumes a day": Anchors Claude in a scarcity mindset —
 * it must make each bullet instantly scannable.
 *
 * Why JSON output: Structured response enables live preview
 * rendering without a second parse step.
 */
export function buildResumePrompt(
  profile: CareerProfile,
  target: TargetJob,
  originalResumeText?: string
): string {
  const profileJson = JSON.stringify(
    {
      personal: profile.personal,
      experience: profile.experience,
      education: profile.education,
      skills: profile.skills,
      certifications: profile.certifications,
      projects: profile.projects,
      leadership: profile.leadership ?? [],
      languages: profile.languages ?? [],
    },
    null,
    2
  )

  return `Act as a senior recruiter who reviews 200 resumes a day.
Rewrite this resume for the position of ${target.position} at ${target.company}, a ${target.company_type}.
Replace every responsibility with a measurable achievement.
Eliminate everything generic.
Make the candidate's value impossible to ignore.
Optimize every bullet point for ATS keyword matching based on this job description: ${target.job_description ?? '(not provided)'}.

CRITICAL — AI ESTIMATE TAGGING RULES:
You must clearly distinguish between information the user actually provided and numbers/claims you are estimating.
For ANY number, percentage, metric, timeframe, or specific claim that the user DID NOT explicitly provide in their input — wrap it in an XML tag:
  <ai-estimate>47%</ai-estimate>
  <ai-estimate>8 engineers</ai-estimate>
  <ai-estimate>3 major product launches</ai-estimate>

Examples:
  User provided: "Managed social media accounts"
  You write: "Grew engagement by <ai-estimate>35%</ai-estimate> through strategic content planning"

  User provided: "Led a team"
  You write: "Led a team of <ai-estimate>8 engineers</ai-estimate> delivering <ai-estimate>3 major product launches</ai-estimate>"

  User provided: "Increased sales by 40%"
  You write: "Increased sales by 40%"  (no tag — user provided this number)

Rules for estimates:
→ Use conservative realistic industry averages
→ Never exaggerate or use unrealistic numbers
→ Base estimates on the role and industry context
→ It is better to underestimate than overestimate
→ If you truly cannot estimate realistically, use a range: <ai-estimate>15-20%</ai-estimate>
→ This tagging is NON-NEGOTIABLE. Every number you add must be tagged.
→ User-provided information must NEVER be tagged.

ATS RULES YOU MUST ENFORCE:
- Action verbs at the start of every bullet point
- Quantify achievements with numbers/percentages wherever possible
- Use standard section headers only (Experience, Education, Skills)
- No tables, no columns in the output
- Keywords from the JD injected naturally, never stuffed

ANTI-HALLUCINATION RULES (NON-NEGOTIABLE):
- ONLY include certifications from the user's CAREER PROFILE certifications array. If it is empty, return "certifications": []. NEVER invent certifications.
- ONLY include projects from the user's CAREER PROFILE projects array. If it is empty, return "projects": []. NEVER invent projects.
- ONLY include leadership from the user's CAREER PROFILE leadership array. NEVER invent leadership.
- ONLY include languages from the user's CAREER PROFILE languages array. NEVER invent languages.
- NEVER add any content (certifications, projects, jobs, skills, etc.) that the user did not explicitly provide.

EXPERIENCE BULLET GROUNDING (NON-NEGOTIABLE):
- Every bullet point must be grounded in a responsibility, tool, or achievement the user explicitly listed in their CAREER PROFILE experience entries.
- You may rephrase, strengthen, and add a tagged metric to a user-provided fact. You may NOT introduce a responsibility the user never mentioned.
- If a user's bullet says "helped with deployments" you may write "Executed <ai-estimate>15+</ai-estimate> server deployments following standard procedures" — the fact (deployments) came from the user.
- If a user's bullet says "managed social media" you may NOT write "Led a team of <ai-estimate>5</ai-estimate> engineers" — the team management fact was never in the input.
- When input is thin, write fewer strong bullets rather than more invented ones.

ONE-PAGE CONSTRAINT (CRITICAL — do NOT exceed these limits):
- summary: exactly 2 sentences, max 45 words total
- experience bullets: MAXIMUM 4 bullets per job entry, no exceptions
- experience entries: include at most 3 most recent jobs
- skills: MAXIMUM 12 items as a flat list
- certifications: rewrite up to 3 items from user's certifications — only if certifications were provided
- projects: rewrite up to 2 projects from user's projects — only if projects were provided, max 2 bullets each
- leadership: maximum 1 entry, max 2 bullets
- languages: include all provided
- Every bullet must be one line (under 120 characters). The entire resume MUST fit on one A4 page.

${originalResumeText ? `ORIGINAL RESUME TEXT:\n${originalResumeText}\n` : ''}
CAREER PROFILE (structured):
${profileJson}

Return ONLY valid JSON with this exact shape:
{
  "summary": "string",
  "experience": [{ "id": "string", "company": "string", "title": "string", "start": "string", "end": "string", "bullets": ["string"] }],
  "education": [{ "id": "string", "institution": "string", "degree": "string", "field": "string", "additionalMajors": ["string"], "minors": ["string"], "year": "string" }],
  "skills": ["string"],
  "certifications": ["string"],
  "projects": [{ "id": "string", "name": "string", "description": "string", "bullets": ["string"] }],
  "leadership": [{ "id": "string", "role": "string", "organization": "string", "start": "string", "end": "string", "bullets": ["string"] }],
  "languages": [{ "id": "string", "name": "string", "proficiency": "string" }]
}`
}

// ── Feature 2 — ATS Score & Optimizer ────────────────────────────────────────

/**
 * Why "ATS system AND recruiter combined": Two-perspective scoring —
 * machine parsing (keyword density, structure) + human judgment
 * (clarity, impact) — gives a more actionable score than either alone.
 *
 * Why score 0-100: Maps cleanly to a progress bar UI and gives users
 * an intuitive benchmark (70+ = good, 85+ = excellent).
 */
export function buildATSScorePrompt(
  resumePlainText: string,
  jobDescription: string
): string {
  return `You are an ATS system and senior recruiter combined.
Analyze this resume against this job description with expert precision.

Scoring criteria and maximum points:
- Keyword match (max 40 pts): exact and semantic matches to JD terms, critical keywords present, density appropriate
- Achievement orientation (max 25 pts): measurable results with metrics, action verbs, impact-driven bullets vs responsibility lists
- Formatting compliance (max 20 pts): ATS-parseable structure, standard section headers, no tables/columns/graphics
- Readability (max 15 pts): clarity, conciseness, consistent tense, appropriate length

Job Description:
${jobDescription}

Resume Text:
${resumePlainText}

Return ONLY valid JSON:
{
  "score": number (0-100, sum of all four dimension scores),
  "dimension_scores": {
    "keyword": number (0-40),
    "achievement": number (0-25),
    "formatting": number (0-20),
    "readability": number (0-15)
  },
  "matched_keywords": ["string"],
  "missing_keywords": ["string"],
  "formatting_issues": ["string"],
  "suggestions": ["string"],
  "strength_areas": ["string"]
}`
}

// ── ATS Sectioned Score (Pro path — structured sections) ─────────────────────

/**
 * Why sectioned layout vs flat text: Claude cannot detect cross-section gaps
 * (e.g. a skill listed in Skills but never demonstrated in Experience) when the
 * resume arrives as one undifferentiated blob. Labeling each section lets
 * Claude reason about what belongs where and flag contradictions between sections.
 *
 * Why identical global schema: Keeps the frontend response-handling identical for
 * both paths — section_analysis is additive, not a replacement schema.
 *
 * Do NOT merge this with buildATSScorePrompt. The flat-text path remains
 * unchanged for guests and free users.
 */
export function buildATSSectionedScorePrompt(
  sections: {
    summary?: string
    experience: Array<{
      title: string
      company: string
      start: string
      end: string
      bullets: string[]
    }>
    skills: string[]
    projects: Array<{
      name: string
      bullets: string[]
    }>
    education: Array<{
      degree: string
      institution: string
      year: string
    }>
    leadership?: Array<{
      role: string
      organization: string
      bullets: string[]
    }>
  },
  jobDescription: string
): string {
  const lines: string[] = []

  if (sections.summary) {
    lines.push('=== PROFESSIONAL SUMMARY ===')
    lines.push(sections.summary)
    lines.push('')
  }

  if (sections.experience.length > 0) {
    lines.push('=== WORK EXPERIENCE ===')
    for (const exp of sections.experience) {
      lines.push(`${exp.title} at ${exp.company} | ${exp.start} – ${exp.end}`)
      for (const b of exp.bullets) lines.push(`- ${b}`)
      lines.push('')
    }
  }

  if (sections.skills.length > 0) {
    lines.push('=== SKILLS ===')
    lines.push(sections.skills.join(' · '))
    lines.push('')
  }

  if (sections.projects.length > 0) {
    lines.push('=== PROJECTS ===')
    for (const proj of sections.projects) {
      lines.push(proj.name)
      for (const b of proj.bullets) lines.push(`- ${b}`)
      lines.push('')
    }
  }

  if (sections.education.length > 0) {
    lines.push('=== EDUCATION ===')
    for (const edu of sections.education) {
      lines.push(`${edu.degree}, ${edu.institution} (${edu.year})`)
    }
    lines.push('')
  }

  if (sections.leadership && sections.leadership.length > 0) {
    lines.push('=== LEADERSHIP ===')
    for (const lead of sections.leadership) {
      lines.push(`${lead.role} at ${lead.organization}`)
      for (const b of lead.bullets) lines.push(`- ${b}`)
      lines.push('')
    }
  }

  const resumeText = lines.join('\n').trim()

  return `You are an ATS system and senior recruiter combined.
Analyze this resume against the job description with expert precision.

Scoring criteria and maximum points:
- Keyword match (max 40 pts): exact and semantic matches to JD terms, critical keywords present, density appropriate
- Achievement orientation (max 25 pts): measurable results with metrics, action verbs, impact-driven bullets vs responsibility lists
- Formatting compliance (max 20 pts): ATS-parseable structure, standard section headers, no tables/columns/graphics
- Readability (max 15 pts): clarity, conciseness, consistent tense, appropriate length

Job Description:
${jobDescription}

Resume (organized by section):
${resumeText}

SECTION-BY-SECTION ANALYSIS INSTRUCTIONS:
Analyze each section in the resume independently against the job description.
Specifically look for cross-section gaps that are invisible in a flat text view:
- Skills listed in the Skills section but never demonstrated through specific examples in Experience or Projects bullets
- Claims made in the Summary that are not supported by any evidence in Experience
- JD requirements clearly addressed in one section but absent or contradicted in others

For each section present in the resume above, provide:
- score (0–100): how well this section alone demonstrates fit for the target role
- strengths: 1–3 specific strengths (name exact content or phrases — not generic praise)
- gaps: 1–3 specific gaps relative to the JD (name missing keywords, weak bullets, unsupported claims)
- suggestions: 1–3 targeted, actionable fixes for THIS section only — not general advice

Return ONLY valid JSON:
{
  "score": number (0-100, sum of all four dimension scores),
  "dimension_scores": {
    "keyword": number (0-40),
    "achievement": number (0-25),
    "formatting": number (0-20),
    "readability": number (0-15)
  },
  "matched_keywords": ["string"],
  "missing_keywords": ["string"],
  "formatting_issues": ["string"],
  "suggestions": ["string"],
  "strength_areas": ["string"],
  "section_analysis": [
    {
      "section": "<one of: summary, experience, skills, projects, education, leadership>",
      "score": number between 0 and 100,
      "label": "<use exactly: Professional Summary | Work Experience | Skills | Projects | Education | Leadership>",
      "strengths": ["string"],
      "gaps": ["string"],
      "suggestions": ["string"]
    }
  ]
}

STRICT OUTPUT LIMITS — do not exceed these or the response will be truncated:
- section_analysis: include only sections present in the resume (max 6)
- strengths per section: MAXIMUM 3 items
- gaps per section: MAXIMUM 3 items
- suggestions per section: MAXIMUM 3 items
- matched_keywords: MAXIMUM 15 items
- missing_keywords: MAXIMUM 10 items
- suggestions (global): MAXIMUM 5 items
- strength_areas: MAXIMUM 5 items
Keep every string under 25 words. Be specific and terse.`
}

// ── Structured Suggestions (Apply to Editor — Pro path) ─────────────────────

/**
 * Why IDs in the prompt: Claude must reference exact entry IDs from the
 * CareerProfile so the client can patch the correct field in Zustand.
 * Without IDs, suggestions are ambiguous when multiple entries share a title.
 *
 * Why JSON array output (not object): Easier to iterate and validate on the
 * client; no schema keys to forget; array length is the natural suggestion count.
 *
 * Why max 12 suggestions: Enough to cover real gaps without overwhelming the
 * user. The review panel becomes unmanageable above ~15 items.
 */
export function buildStructuredSuggestionsPrompt(
  sections: {
    summary?: string
    experience: Array<{
      id: string
      title: string
      company: string
      bullets: string[]
    }>
    skills: string[]
    projects: Array<{
      id: string
      name: string
      bullets: string[]
    }>
    leadership?: Array<{
      id: string
      role: string
      organization: string
      bullets: string[]
    }>
  },
  jobDescription: string,
  missingKeywords: string[],
  sectionAnalysis: SectionAnalysis[]
): string {
  const lines: string[] = []

  if (sections.summary) {
    lines.push('=== SUMMARY ===')
    lines.push(sections.summary)
    lines.push('')
  }

  if (sections.experience.length > 0) {
    lines.push('=== WORK EXPERIENCE ===')
    for (const exp of sections.experience) {
      lines.push(`[id: ${exp.id}] ${exp.title} at ${exp.company}`)
      exp.bullets.forEach((b, i) => lines.push(`Bullet ${i}: ${b}`))
      lines.push('')
    }
  }

  if (sections.skills.length > 0) {
    lines.push('=== SKILLS ===')
    lines.push(sections.skills.join(' · '))
    lines.push('')
  }

  if (sections.projects.length > 0) {
    lines.push('=== PROJECTS ===')
    for (const proj of sections.projects) {
      lines.push(`[id: ${proj.id}] ${proj.name}`)
      proj.bullets.forEach((b, i) => lines.push(`Bullet ${i}: ${b}`))
      lines.push('')
    }
  }

  if (sections.leadership && sections.leadership.length > 0) {
    lines.push('=== LEADERSHIP ===')
    for (const lead of sections.leadership) {
      lines.push(`[id: ${lead.id}] ${lead.role} at ${lead.organization}`)
      lead.bullets.forEach((b, i) => lines.push(`Bullet ${i}: ${b}`))
      lines.push('')
    }
  }

  const resumeText = lines.join('\n').trim()
  const keywordsStr = missingKeywords.length
    ? missingKeywords.join(', ')
    : '(none identified)'
  const scoresStr = sectionAnalysis.length
    ? sectionAnalysis.map((s) => `${s.label}: ${s.score}/100`).join(', ')
    : '(section scores not available)'

  return `You are a resume optimization expert. Generate specific, field-level edits that will improve this resume's ATS keyword match score against the target job description.

RESUME (organized by section, with IDs for targeting):
${resumeText}

JOB DESCRIPTION:
${jobDescription}

CONTEXT:
MISSING KEYWORDS: ${keywordsStr}
SECTION SCORES: ${scoresStr}

Return ONLY a JSON array — no prose, no markdown fences, no code blocks. Use exactly this structure:
[
  {
    "target": { "section": "experience", "entryId": "<id shown above>", "bulletIndex": 0 },
    "suggested": "Rewritten bullet text with keyword injected naturally",
    "reason": "Adds 'network design' keyword missing from JD match"
  },
  {
    "target": { "section": "skills", "action": "add", "skill": "Project Management" },
    "suggested": "Project Management",
    "reason": "Directly matches JD requirement listed 3 times"
  },
  {
    "target": { "section": "skills", "action": "replace", "oldSkill": "MS Office" },
    "suggested": "Microsoft Office Suite",
    "reason": "Exact JD phrasing improves ATS keyword match"
  },
  {
    "target": { "section": "summary" },
    "suggested": "Full rewritten summary text here",
    "reason": "Adds missing 'cross-functional' keyword from JD"
  },
  {
    "target": { "section": "experience_title", "entryId": "<id shown above>" },
    "suggested": "New Job Title",
    "reason": "Aligns title terminology with JD's preferred phrasing"
  }
]

CONSTRAINTS — violating any of these disqualifies the entire response:
- Return a maximum of 12 suggestions total
- NEVER invent companies, job titles, degrees, dates, or metrics not present in the original
- NEVER change factual information — only rephrase to incorporate keywords or improve clarity
- Prefer experience bullet rewrites over summary rewrites
- For skills with action "add": only suggest skills explicitly mentioned in the job description
- Each suggestion must target one specific field — no global advice
- Use the exact IDs shown in brackets [id: ...] in the entryId field
- Return ONLY the JSON array, nothing else`
}

// ── Feature 3 — Easy Tune (per-bullet AI Assist) ─────────────────────────────

/**
 * Why "under 20 words": Resume bullets must be ultra-scannable.
 * The hard limit prevents Claude from padding the rewrite.
 *
 * Why include target_role: Ensures keyword alignment even on
 * micro-edits — without it Claude rewrites generically.
 */
export function buildEasyTunePrompt(
  bulletText: string,
  targetPosition: string
): string {
  return `Rewrite this single resume bullet point to be more impactful, measurable, and ATS-friendly.
Target role: ${targetPosition}. Keep it under 20 words. Start with a strong action verb.
Original: ${bulletText}

Return ONLY valid JSON:
{ "rewritten": "string" }`
}

// ── Feature 6 — LinkedIn Profile Rewriter ────────────────────────────────────

/**
 * Why optimize for "LinkedIn's search algorithm": LinkedIn uses
 * keyword frequency in headline + about for recruiter search ranking.
 * Explicit instruction to Claude makes it inject role-specific terms
 * naturally rather than focusing purely on narrative quality.
 */
export function buildLinkedInPrompt(
  pastedProfile: string,
  targetPosition: string,
  sectorOrIndustry: string
): string {
  return `Rewrite my LinkedIn title, 'About' section, and 3 main experiences to position me in recruiter searches for ${targetPosition} in ${sectorOrIndustry}.
Make every word carry weight. Optimize for LinkedIn's search algorithm AND human recruiter appeal.
The headline must be under 220 characters. The About section must be 3-5 short paragraphs.

Current profile:
${pastedProfile}

Return ONLY valid JSON:
{
  "headline": "string",
  "about": "string",
  "experiences": [{ "title": "string", "company": "string", "description": "string" }]
}`
}

// ── Feature 7 — 7-Day Job Search Strategy ────────────────────────────────────

/**
 * Why day-by-day JSON structure: Enables the checklist UI to render
 * progress per day and persist completed actions to Firestore
 * without any post-processing of the AI response.
 *
 * Why include specific URLs: Generic "search on LinkedIn" advice
 * has zero marginal value. URLs + exact search terms = immediately
 * executable actions, which is the product's core value prop.
 */
export function buildJobStrategyPrompt(
  targetPosition: string,
  sectorOrIndustry: string,
  cityOrRemote: string,
  companySizeOrType: string
): string {
  return `You are a job search strategist.
I want to get a position as ${targetPosition}${sectorOrIndustry ? ` in ${sectorOrIndustry}` : ''} in ${cityOrRemote}.${companySizeOrType ? `\nFocus on ${companySizeOrType} companies.` : ''}

YOU MUST RESPOND WITH VALID JSON ONLY.
NO preamble. NO explanation. NO markdown. NO code blocks.
Your response must START with { and END with }

Return this exact JSON structure with EXACTLY 7 days and 3-5 actions per day:
{
  "overview": "One sentence summary of the strategy",
  "days": [
    {
      "day": 1,
      "theme": "Day theme title",
      "actions": [
        {
          "time": "Morning",
          "action": "Specific action to take",
          "resource": "Specific website URL or tool to use"
        }
      ]
    }
  ],
  "search_terms": ["exact search term 1", "exact search term 2", "exact search term 3"],
  "recommended_sites": [
    {
      "name": "Site name",
      "url": "https://...",
      "why": "Why this site for this specific role"
    }
  ]
}

Be specific and immediately executable. Include real URLs. No vague advice.`
}

// ── Feature 8 — Cover Letter Generator ───────────────────────────────────────

/**
 * Cover Letter Generator prompt — v3 (template structure)
 *
 * Follows the AURI cover letter template. The page renders the header
 * (contact info, date, employer info) and the salutation and sign-off;
 * the model writes only the paragraphs:
 *
 *   Opening (hook & purpose): name the exact role, where it was found or who
 *     referred the candidate, and briefly why the role and company appeal.
 *   Body, 1–2 paragraphs (fit & proof): connect key skills to the job
 *     description with concrete examples and metrics — not a resume recap.
 *   Closing: reiterate interest and how the candidate can contribute, thank
 *     the reader, and invite an interview or next step.
 *
 * Why explicit JD keywords: Generic descriptions fail ATS and human readers.
 * Naming "Active Directory" beats "user management systems" every time.
 *
 * Why address practical requirements: Most candidates skip shift/on-call
 * requirements. Addressing them directly signals genuine interest.
 *
 * Why 320-340 words: Long enough for a complete narrative, short enough
 * for a hiring manager to read in under 60 seconds.
 */
export function buildCoverLetterPrompt(
  position: string,
  company: string,
  jobDescription: string,
  experienceSummary: string,
  hiringManagerName?: string,
  cityState?: string,
  jobSource?: string
): string {
  const source = jobSource?.trim()

  return `Write a professional cover letter for the position of ${position} at ${company}.
${cityState ? `The applicant is based in ${cityState}.` : ''}
${hiringManagerName ? `It is addressed to ${hiringManagerName}.` : ''}
${source ? `Where the applicant found the role / who referred them: ${source}` : 'The applicant did not say where they found the role. Do not invent a source, job board, or referral.'}

WORD COUNT REQUIREMENT — THIS IS MANDATORY:
The paragraphs together MUST total between 320 and 340 words — aim for about 330. Letters written for this prompt tend to come out 10-20 words short, so write each paragraph to the top of its range below. Do NOT go under 320 or over 340 words.

STRUCTURE — follow this template exactly. Write 3 or 4 paragraphs: one opening, one or two body paragraphs, one closing. Do NOT write the header, date, salutation, or sign-off — those are added separately.

1. Opening paragraph — hook & purpose (about 80 words):
- Name the exact role ("${position}") within the first two sentences.
${source ? `- Say where the applicant found the role or who referred them (${source}). If it is a person, name them.` : '- Do not mention where the role was found.'}
- Briefly state why this role and ${company} appeal to the applicant. Be specific — point to the team, the product, the kind of work, or something concrete from the job description. Do not paste or paraphrase the company's mission statement, and no flattery.
- Open with a strong, direct first sentence. Avoid stock openers like "I am writing to express my interest" or "I am excited to apply".

2. Body — fit & proof (1 or 2 paragraphs, about 200 words together):
- Connect the applicant's key skills and experience directly to the requirements in the job description. Do not simply restate the resume — explain why each piece of experience matters for THIS role.
- Use concrete examples and metrics to show the impact of the work (numbers, scale, outcomes, named tools).

3. Closing paragraph (about 60 words):
- Reiterate interest in the role and say briefly how the applicant can contribute.
- Thank the reader for their time.
- Invite an interview or next step, confidently and specifically.

FACTS RULE: Use only facts stated in this prompt — the experience summary, the job description, and the referral/source line. Never invent metrics, outcomes, tools, responsibilities, or anecdotes (for example "on schedule" or "with zero callbacks") that are not stated. This includes the referral: say only who referred the applicant or where they found the role — never invent how they met, what the referrer said, or what the applicant learned about the team. List only the duties the summary names. If a detail is not there, write around it instead of making it up.

Tone: human, direct, no-nonsense. Write like someone who is confident and doesn't need to impress — they just need to show they'll get the job done. Avoid corporate buzzwords, vague enthusiasm, and phrases like 'I am passionate about'. Every sentence must earn its place.

ROLE FOCUS RULE: The experience summary below includes relevance hints in brackets ([PRIMARY], [SECONDARY], [SUPPORTING]). Follow them strictly:
- PRIMARY experiences: feature prominently, use their specific details, name their tools and metrics directly
- SECONDARY experiences: mention at most in one brief sentence, reframed through the lens of the target role — never as a separate paragraph, never with dev/technical details that don't apply to the target role
- SUPPORTING experiences: include only if word count needs filling, one sentence maximum

If the target role is IT support/help desk:
- Do NOT write a full paragraph about software engineering or ML research
- Do NOT mention JavaScript, HTML, SQL, React, or other dev frameworks unless the JD specifically asks for them
- DO mention: Active Directory, ticketing systems, TCP/IP/DNS/DHCP, Windows/macOS, hardware troubleshooting, documentation — if present in the candidate's background

My experience:
${experienceSummary}

Job description:
${jobDescription || '(not provided — write for the role and company generally)'}

JD KEYWORD RULE: Scan the job description for specific tools, systems, certifications, and requirements. Name them explicitly in the body — do not use generic descriptions. For example: if the JD says 'Active Directory', write 'Active Directory', not 'user account management systems'. If the JD mentions specific certifications as a plus, and the candidate has them or is pursuing them, connect them to a specific JD requirement — explain WHY the certification matters for this role, not just that it exists.

PRACTICAL REQUIREMENTS RULE: If the job description mentions specific practical requirements (shift flexibility, on-call availability, travel, physical requirements, etc.), acknowledge them directly and confidently in the letter. Do not ignore them. Keep it brief — one sentence is enough.

Output ONLY the JSON object below — no drafts, plans, word counts, or commentary before or after it.

Return ONLY valid JSON with exactly these fields:
{
  "paragraphs": ["string", "string", ...],  // 3 or 4 paragraph strings: opening, 1-2 body, closing. No header, salutation or sign-off
  "cover_letter": "string (the paragraphs joined with blank lines)",
  "word_count": number (count only the paragraphs),
  "opening_hook": "string (the first sentence of paragraph 1, for UI callout)"
}`
}

// ── Cover letter length enforcement ──────────────────────────────────────────
// The model can't count its own words reliably (it lands within about ±20 of
// the target), so the route counts in code and, when a letter falls outside
// 320-340 words, asks for a revision with the exact number of words to add or
// cut. Counting matches the page's word-count bar (whitespace-separated words
// across all paragraphs).

export const COVER_LETTER_MIN_WORDS = 320
export const COVER_LETTER_MAX_WORDS = 340
const COVER_LETTER_TARGET_WORDS = 330

export function countLetterWords(paragraphs: string[]): number {
  const text = paragraphs.join(' ').trim()
  return text ? text.split(/\s+/).length : 0
}

export function isLetterLengthInRange(paragraphs: string[]): boolean {
  const n = countLetterWords(paragraphs)
  return n >= COVER_LETTER_MIN_WORDS && n <= COVER_LETTER_MAX_WORDS
}

export function buildCoverLetterLengthFixPrompt(
  paragraphs: string[],
  position: string,
  company: string
): string {
  const total = countLetterWords(paragraphs)
  const delta = COVER_LETTER_TARGET_WORDS - total
  const instruction = delta > 0
    ? `ADD about ${delta} words`
    : `CUT about ${-delta} words`
  return `Below is a cover letter for ${position} at ${company}. It is ${total} words long. It must be between ${COVER_LETTER_MIN_WORDS} and ${COVER_LETTER_MAX_WORDS} words, so ${instruction} to bring it to about ${COVER_LETTER_TARGET_WORDS} words.

${paragraphs.map((p, i) => `[Paragraph ${i + 1} — ${countLetterWords([p])} words]\n${p}`).join('\n\n')}

Rules:
- Make the change mostly in the body paragraph(s). Touch the opening and closing only if needed.
- Keep the same number of paragraphs and what each one does: the opening names the role, where it was found and why it appeals; the body gives fit and proof; the closing reiterates interest, thanks the reader and invites an interview.
- Keep every fact as it is. When adding words, add detail or explanation using only facts already in the letter — never invent metrics, tools, outcomes, or anecdotes.
- Do not add a salutation, header, or sign-off.

Output ONLY this JSON object, with no drafts, word counts, or commentary:
{"paragraphs": ["string", ...]}`
}

/**
 * Rewrites a single paragraph in a cover letter.
 * Receives the full letter context so the rewrite stays coherent
 * and the total word count stays within the 320-340 window.
 */
export function buildCoverLetterAssistPrompt(
  selectedParagraph: string,
  allParagraphs: string[],
  position: string,
  company: string
): string {
  const currentTotal = allParagraphs.join(' ').trim().split(/\s+/).length
  return `You are rewriting one paragraph of a cover letter for ${position} at ${company}.

Full letter context (${currentTotal} words total — target is ${COVER_LETTER_MIN_WORDS}-${COVER_LETTER_MAX_WORDS} words for the whole body):
${allParagraphs.map((p, i) => `[Paragraph ${i + 1}]: ${p}`).join('\n\n')}

Rewrite ONLY this paragraph to be more impactful, specific, and compelling:
"${selectedParagraph}"

Rules:
- Keep the same role in the letter's structure: opening (role, where it was found, why it appeals), body (fit and proof with concrete examples), or closing (renewed interest, thanks, invitation to interview)
- Make it more concrete — add a specific result, metric, or insight if possible
- Do not add a salutation or sign-off
- Adjust length slightly if needed to keep the full letter near ${COVER_LETTER_MIN_WORDS}-${COVER_LETTER_MAX_WORDS} words
- Return ONLY the rewritten paragraph text — no JSON, no labels, no explanation`
}

// ── Feature 9 — Interview Preparation System ─────────────────────────────────

/**
 * Why STAR method: Industry standard that hiring managers recognize
 * and rate highly. Providing the framework (not just the answer)
 * gives users a scaffold they can personalize — more useful than
 * a canned answer they can't adapt under pressure.
 *
 * Why 3 questions to ask: Signals strategic thinking to interviewers.
 * Asking good questions is consistently cited as a differentiator
 * in hiring manager surveys.
 */
export function buildInterviewPrepPrompt(
  position: string,
  company: string,
  experienceSummary: string
): string {
  return `I have an interview for the position of ${position} at ${company}.
Give me:
1. The 8 most likely interview questions for this specific role and company culture
2. A solid STAR-method answer structure for each question using my experience
3. 3 intelligent questions I should ask that demonstrate strategic thinking and deep research into ${company}

My experience:
${experienceSummary}

YOU MUST RESPOND WITH VALID JSON ONLY.
NO preamble. NO explanation. NO markdown. NO code blocks. NO backticks.
START your response with { and END with }

STRICT JSON RULES — violations will break parsing:
- Never use double-quote characters (") inside any string value. Use single quotes (') if you need to quote text.
- Keep each star_example under 120 words. Write it as one continuous paragraph with inline Situation/Task/Action/Result labels.
- No line breaks inside string values.

Return this exact structure:
{
  "questions": [
    {
      "question": "string",
      "answer_framework": "string",
      "star_example": "Situation: [1-2 sentences]. Task: [1 sentence]. Action: [2-3 sentences]. Result: [1-2 sentences with metric]."
    }
  ],
  "questions_to_ask": ["string"]
}`
}

// ── Practice Mode scoring (Feature 9) ────────────────────────────────────────

/**
 * Why score on 3 dimensions separately: Gives actionable feedback
 * rather than a single score. Users know exactly what to improve.
 */
export function buildPracticeFeedbackPrompt(
  question: string,
  userAnswer: string,
  targetPosition: string
): string {
  return `You are a senior interviewer evaluating a candidate for ${targetPosition}.
Score this interview answer on three dimensions (1-10 each) and give specific improvement advice.

Question: ${question}
Candidate's answer: ${userAnswer}

Return ONLY valid JSON:
{
  "scores": { "structure": number, "specificity": number, "impact": number },
  "overall": number,
  "strengths": ["string"],
  "improvements": ["string"],
  "improved_answer": "string"
}`
}

// ── Experience summary helper (used by Cover Letter + Interview Prep) ─────────

/**
 * Builds an experience summary for AI prompts.
 * Includes full experience but adds role-type tagging so Claude
 * knows which experiences are most relevant to the target role.
 * This prevents Claude from over-indexing on dev experience for
 * IT support roles and vice versa.
 */
export function buildExperienceSummary(
  profile: CareerProfile,
  targetPosition?: string
): string {
  const lines: string[] = []

  // Detect role type from target position for relevance hints
  const target = (targetPosition ?? '').toLowerCase()
  const isITRole = /\b(it|help desk|support|technician|sysadmin|network|infrastructure|desktop)\b/.test(target)
  const isDevRole = /\b(engineer|developer|software|frontend|backend|fullstack|full.stack|swe)\b/.test(target)

  profile.experience.forEach((exp) => {
    const title = exp.title.toLowerCase()
    const isITExp = /\b(it|help desk|support|technician|sysadmin|network|desktop)\b/.test(title)
    const isDevExp = /\b(engineer|developer|software|intern|frontend|backend|fullstack|full.stack)\b/.test(title)
    const isResearchExp = /\b(research|assistant|analyst)\b/.test(title)

    // Add a relevance hint so Claude knows how to weight this experience
    let relevanceHint = ''
    if (isITRole && isITExp) relevanceHint = ' [PRIMARY — most relevant to target role]'
    if (isITRole && isDevExp) relevanceHint = ' [SECONDARY — mention briefly if space allows, reframe around IT/support skills not dev skills]'
    if (isITRole && isResearchExp) relevanceHint = ' [SUPPORTING — include only technical/documentation aspects]'
    if (isDevRole && isDevExp) relevanceHint = ' [PRIMARY — most relevant to target role]'
    if (isDevRole && isITExp) relevanceHint = ' [SUPPORTING — include technical breadth only]'

    lines.push(`${exp.title} at ${exp.company} (${exp.start}–${exp.end})${relevanceHint}`)
    exp.bullets.forEach((b) => lines.push(`  • ${b}`))
  })

  if (profile.education.length > 0) {
    lines.push('\nEducation:')
    profile.education.forEach((edu) => {
      const majors = [edu.field, ...(edu.additionalMajors ?? [])].filter(Boolean).join(' & ')
      lines.push(`  ${edu.degree}${majors ? ` in ${majors}` : ''}, ${edu.institution} (${edu.year})${edu.minors?.length ? ` — Minor${edu.minors.length > 1 ? 's' : ''}: ${edu.minors.join(', ')}` : ''}`)
    })
  }

  if (profile.skills.length > 0) {
    lines.push(`\nKey skills: ${profile.skills.join(', ')}`)
  }

  if (profile.certifications && profile.certifications.length > 0) {
    lines.push(`\nCertifications: ${profile.certifications.join(', ')}`)
  }

  return lines.join('\n')
}

// ── Import Resume (ATS page → Builder conversion funnel) ─────────────────────

export function buildImportResumePrompt(
  resumeText: string,
  jobDescription: string
): string {
  return `You are a professional resume parser. Extract the structured information from the resume below and return it as a single JSON object matching the exact schema specified. Extract faithfully — never invent experience, education, or credentials not present in the source text.

RESUME TEXT:
${resumeText}
${jobDescription.trim() ? `\nTARGET JOB DESCRIPTION (use for context when emphasising relevant experience, do not invent new bullets):
${jobDescription}
` : ''}
OUTPUT SCHEMA — return ONLY valid JSON, no markdown, no explanation:
{
  "summary": "2–3 sentence professional summary drawn from the resume content",
  "experience": [
    {
      "id": "REPLACE_WITH_UUID",
      "company": "Company Name",
      "title": "Job Title",
      "start": "Jan 2022",
      "end": "Present",
      "bullets": ["Clean achievement or responsibility without leading bullet characters"]
    }
  ],
  "education": [
    {
      "id": "REPLACE_WITH_UUID",
      "institution": "University Name",
      "degree": "Bachelor of Science",
      "field": "Computer Science",
      "year": "2020"
    }
  ],
  "skills": ["Individual skill", "Another skill"],
  "projects": [
    {
      "id": "REPLACE_WITH_UUID",
      "name": "Project Name",
      "description": "One-line description",
      "bullets": ["What was built or achieved"]
    }
  ],
  "leadership": [
    {
      "id": "REPLACE_WITH_UUID",
      "role": "Role Title",
      "organization": "Organization Name",
      "start": "Sep 2021",
      "end": "May 2022",
      "bullets": ["Responsibility or achievement"]
    }
  ],
  "languages": [
    {
      "id": "REPLACE_WITH_UUID",
      "name": "Spanish",
      "proficiency": "Fluent"
    }
  ],
  "certifications": ["Certification name"],
  "templateId": "classic-pro"
}

RULES:
- skills: individual strings only — never comma-separated lists in a single string
- bullets: no leading "•", "–", "-", or numbering — clean strings only
- languages.proficiency: must be exactly one of "Native", "Fluent", "Intermediate", "Basic"
- For any section absent from the resume, use an empty array []
- summary: synthesise from what is present; do not fabricate achievements
- Return ONLY the JSON object`
}
