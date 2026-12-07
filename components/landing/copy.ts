// Landing page copy for / (components/landing/Landing.tsx).

export type Lang = 'en' | 'ko'

export type Step = {
  n: string
  id?: string
  title: string
  body: string
  pro?: boolean
  link: { label: string; href: string }
  example:
    | { kind: 'score'; label: string; value: string; ariaLabel: string; note: string }
    | { kind: 'tune'; before: string; active: string; after: string }
    | { kind: 'letter'; text: string; caption: string }
    | { kind: 'interview'; counter: string; question: string; star: [string, string, string, string] }
}

export type PricingCopy = {
  title: string
  body: string
  groupLabel: string
  monthly: string
  annual: string
  annualShort: string
  tableCaption: string
  planHeader: string
  free: { name: string; price: string; note: string; summary: string; cta: string }
  pro: { name: string; cta: string; summary: string }
  price: Record<'monthly' | 'annual', { amount: string; unit: string; note: string }>
  included: string
  notIncluded: string
  rows: { feature: string; free: string | null; pro: string; strong?: boolean }[]
  currencyNote: string | null
}

export type NavCopy = {
  home: string
  mainLabel: string
  links: { label: string; href: string }[]
  login: string
  start: string
  menuOpen: string
  menuClose: string
}

export type LandingCopy = {
  lang: Lang
  skip: string
  nav: NavCopy
  hero: { eyebrow: string; title: string; body: string; cta: string; upload: string; note: string }
  demo: {
    tailoringFor: string
    role: string
    atsLong: string
    atsShort: string
    beforeAria: string
    afterAria: string
    jobPost: string
    jobPostHtml: { text: string; mark?: boolean }[]
    jobPostShortHtml: { text: string; mark?: boolean }[]
    found: string
    missing: string
    foundSummary: (found: number, total: number) => string
    missingSummary: (words: string) => string
    bullet: string
    before: string
    after: string
    beforeText: string
    afterHtml: { text: string; mark?: boolean }[]
    keep: string
    retry: string
    caption: string
  }
  differences: {
    title: string
    body: string
    headers: [string, string, string]
    mobileLabels: [string, string]
    rows: { topic: string; home: string; abroad: string }[]
  } | null
  how: {
    title: string
    body: string
    proBadge: string
    steps: Step[]
    alsoLabel: string
    also: { title: string; body: string; href: string }[]
  }
  testimonialLabel: string
  pricing: PricingCopy
  footer: { copyright: string; label: string; links: { label: string; href: string }[] }
}

const KEYWORDS = ['Tableau', 'SQL', 'stakeholders', 'Python']

const jobPost = [
  { text: 'You will build dashboards in ' },
  { text: 'Tableau', mark: true },
  { text: ', write ' },
  { text: 'SQL', mark: true },
  { text: ' against large order datasets, and present findings to ' },
  { text: 'stakeholders', mark: true },
  { text: ' in sales and finance. Experience with ' },
  { text: 'Python', mark: true },
  { text: ' is a plus.' },
]
const jobPostShort = [
  { text: 'Build dashboards in ' },
  { text: 'Tableau', mark: true },
  { text: ', write ' },
  { text: 'SQL', mark: true },
  { text: ' against order data, present to ' },
  { text: 'stakeholders', mark: true },
  { text: '. ' },
  { text: 'Python', mark: true },
  { text: ' is a plus.' },
]
const afterBullet = [
  { text: 'Built weekly ' },
  { text: 'Tableau', mark: true },
  { text: ' dashboards from ' },
  { text: 'SQL', mark: true },
  { text: ' queries on order data, used by sales and finance ' },
  { text: 'stakeholders', mark: true },
  { text: ' in quota reviews.' },
]

export const DEMO_KEYWORDS = KEYWORDS

const LETTER =
  'Dear Hiring Team, your posting asks for someone who can turn order data into decisions sales can act on. For the past two years that has been most of my week.'
const QUESTION = "Tell me about a time your analysis changed a stakeholder's decision."

export const en: LandingCopy = {
  lang: 'en',
  skip: 'Skip to content',
  nav: {
    home: 'AURI home',
    mainLabel: 'Main',
    links: [
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Blog', href: '/blog' },
    ],
    login: 'Log in',
    start: 'Start free',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
  },
  hero: {
    eyebrow: 'Resume, cover letter, interview prep',
    title: 'Paste the job post. Get a resume written for it.',
    body: 'AURI reads the posting, rewrites your resume to match it, and shows which keywords are still missing before you apply.',
    cta: 'Start free',
    upload: 'Upload an existing resume',
    note: 'Free plan includes 3 AI generations a month. No credit card required.',
  },
  demo: {
    tailoringFor: 'Tailoring for: ',
    role: 'Data Analyst, Sample Co.',
    atsLong: 'ATS match ',
    atsShort: 'ATS ',
    beforeAria: 'before 61',
    afterAria: 'after 87',
    jobPost: 'Job post',
    jobPostHtml: jobPost,
    jobPostShortHtml: jobPostShort,
    found: 'Found',
    missing: 'Missing',
    foundSummary: (f, t) => `Found ${f} of ${t}`,
    missingSummary: (w) => `Missing: ${w}`,
    bullet: 'Your resume, one bullet',
    before: 'Before',
    after: 'After',
    beforeText: 'Made weekly reports for the sales team.',
    afterHtml: afterBullet,
    keep: 'Keep rewrite',
    retry: 'Try again',
    caption: 'Sample job post and output.',
  },
  differences: null,
  how: {
    title: 'One job post, from resume to interview.',
    body: 'Everything below works from the same two inputs: your background and the posting you are applying to. You add them once.',
    proBadge: 'Pro',
    steps: [
      {
        n: '01',
        id: 'ats',
        title: 'Tailor the resume',
        body: 'Paste your current resume or fill in your background, then add the job post. AURI writes a version for that role and scores the match in real time.',
        link: { label: 'Open the resume builder', href: '/dashboard/resume' },
        example: {
          kind: 'score',
          label: 'ATS match',
          value: '87 / 100',
          ariaLabel: 'Sample ATS match score, 87 out of 100',
          note: 'Formatted for Workday, Greenhouse, Lever and iCIMS.',
        },
      },
      {
        n: '02',
        title: 'Fix it line by line',
        body: 'Easy Tune lets you edit inline and rewrite a single bullet without touching the rest. Keep what reads like you, discard what does not.',
        link: { label: 'Try Easy Tune', href: '/dashboard/resume' },
        example: {
          kind: 'tune',
          before: 'Led migration of reporting from Excel to a shared database.',
          active: "Moved the team's weekly reporting from Excel files to a shared SQL database, removing manual copy-paste.",
          after: 'Presented monthly results to regional managers.',
        },
      },
      {
        n: '03',
        title: 'Write the cover letter',
        body: 'A 280 to 300 word letter built from the same resume and posting, so the two tell one story.',
        link: { label: 'Open the cover letter generator', href: '/dashboard/cover-letter' },
        example: { kind: 'letter', text: LETTER, caption: 'Sample opening, full letter 280–300 words' },
      },
      {
        n: '04',
        title: 'Prepare for the interview',
        body: 'Eight questions you are likely to be asked for this role, each with a STAR outline drawn from your own experience, as flip cards.',
        pro: true,
        link: { label: 'Open interview prep', href: '/dashboard/interview' },
        example: {
          kind: 'interview',
          counter: 'Question 3 of 8',
          question: QUESTION,
          star: ['Situation', 'Task', 'Action', 'Result'],
        },
      },
    ],
    alsoLabel: 'Also in Pro, for the search as a whole',
    also: [
      {
        title: 'LinkedIn Rewriter',
        body: 'Rewrites your profile so recruiters searching for the role can find it.',
        href: '/dashboard/linkedin',
      },
      {
        title: '7-Day Job Strategy',
        body: 'A personal, day-by-day plan for the week of your search.',
        href: '/dashboard/strategy',
      },
    ],
  },
  testimonialLabel: 'From someone who used it',
  pricing: {
    title: 'Two plans.',
    body: 'Free covers the resume and cover letter. Pro removes the limit and adds the rest.',
    groupLabel: 'Billing period',
    monthly: 'Monthly',
    annual: 'Yearly, 2 months free',
    annualShort: 'Yearly',
    tableCaption: 'Free and Pro plan comparison',
    planHeader: 'Plan',
    free: {
      name: 'Free',
      price: '$0',
      note: 'No charge',
      summary: '3 AI generations a month. Resume builder, ATS optimizer and cover letter generator.',
      cta: 'Start free',
    },
    pro: {
      name: 'Pro',
      cta: 'Start with Pro',
      summary:
        'Unlimited AI generations. Everything in Free, plus the Resume Rewriter, interview prep, LinkedIn Rewriter, the 7-Day Job Strategy and priority support.',
    },
    price: {
      monthly: { amount: '$19', unit: '/ month', note: 'Billed monthly, or $190 a year' },
      annual: { amount: '$190', unit: '/ year', note: 'Works out to $15.83 a month, 2 months free' },
    },
    included: 'Included',
    notIncluded: 'Not included',
    rows: [
      { feature: 'AI generations', free: '3 a month', pro: 'Unlimited', strong: true },
      { feature: 'Resume builder and ATS optimizer', free: 'Included', pro: 'Included' },
      { feature: 'Cover letter generator', free: 'Included', pro: 'Included' },
      { feature: 'Resume Rewriter', free: null, pro: 'Included' },
      { feature: 'Interview prep', free: null, pro: 'Included' },
      { feature: 'LinkedIn Rewriter', free: null, pro: 'Included' },
      { feature: '7-Day Job Strategy', free: null, pro: 'Included' },
      { feature: 'Priority support', free: null, pro: 'Included' },
    ],
    currencyNote: null,
  },
  footer: {
    copyright: '© 2026 AURI',
    label: 'Footer',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Contact', href: '/contact' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
}
