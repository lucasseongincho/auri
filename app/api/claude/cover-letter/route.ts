import { NextRequest } from 'next/server'
import { streamClaude, toSanitizedTextStream, buildErrorResponse } from '@/lib/claude'
import { buildCoverLetterPrompt, buildCoverLetterAssistPrompt } from '@/lib/prompts'
import { generateLetter } from '@/lib/coverLetter'
import { checkRateLimit, getIdentifier, rateLimitResponse } from '@/lib/rateLimit'
import { getAuthenticatedUser } from '@/lib/verifyAuth'
import { checkAndIncrementFreeUsage } from '@/lib/freeTier'

export const runtime = 'nodejs'
export const maxDuration = 60

interface CoverLetterRequestBody {
  mode?: 'generate' | 'assist'
  position: string
  company: string
  jobDescription: string
  experienceSummary: string
  hiringManagerName?: string
  cityState?: string
  jobSource?: string // where the role was found / who referred the applicant
  uid?: string
  isPro?: boolean
  // assist mode
  selectedParagraph?: string
  allParagraphs?: string[]
}

async function attemptStream(prompt: string, retryCount = 0): Promise<ReadableStream<Uint8Array>> {
  try {
    const claudeStream = await streamClaude(prompt, 2500)
    return toSanitizedTextStream(claudeStream)
  } catch (err) {
    const status = (err as { status?: number }).status
    if (status === 529 && retryCount < 1) {
      await new Promise((r) => setTimeout(r, 2000))
      return attemptStream(prompt, retryCount + 1)
    }
    throw err
  }
}

export async function POST(req: NextRequest) {
  try {
    const contentLength = parseInt(req.headers.get('content-length') ?? '0')
    if (contentLength > 50_000) {
      return Response.json({ error: 'Request too large', code: 'PAYLOAD_TOO_LARGE' }, { status: 413 })
    }
    const body = await req.json() as CoverLetterRequestBody

    // Server-side auth + rate limiting
    const verifiedUser = await getAuthenticatedUser(req)
    const identifier = getIdentifier(req, verifiedUser?.uid)
    const { allowed, retryAfter } = await checkRateLimit(identifier, verifiedUser?.isPro ?? false)
    if (!allowed) return rateLimitResponse(retryAfter)

    // Free tier monthly limit (authenticated non-pro users only)
    if (verifiedUser && !verifiedUser.isPro) {
      const freeTier = await checkAndIncrementFreeUsage(verifiedUser.uid)
      if (!freeTier.allowed) {
        return Response.json({
          success: false,
          error: 'FREE_TIER_LIMIT_REACHED',
          message: 'You have used all 3 free generations this month. Upgrade to Pro for unlimited access.',
          used: freeTier.used,
          limit: freeTier.limit,
        }, { status: 403 })
      }
    }

    if (!body.position?.trim() || !body.company?.trim()) {
      return buildErrorResponse('position and company are required', 400)
    }

    if (body.mode === 'assist') {
      if (!body.selectedParagraph || !body.allParagraphs?.length) {
        return buildErrorResponse('selectedParagraph and allParagraphs are required for assist mode', 400)
      }
      const prompt = buildCoverLetterAssistPrompt(
        body.selectedParagraph,
        body.allParagraphs,
        body.position,
        body.company
      )
      const stream = await attemptStream(prompt)
      return new Response(stream, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Transfer-Encoding': 'chunked',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }

    const prompt = buildCoverLetterPrompt(
      body.position,
      body.company,
      body.jobDescription ?? '',
      body.experienceSummary ?? '',
      body.hiringManagerName,
      body.cityState,
      body.jobSource?.slice(0, 200)
    )
    const letter = await generateLetter(prompt, body.position, body.company)

    // Same content type as before: the page reads the body as text and parses the JSON
    return new Response(JSON.stringify(letter), {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (err) {
    return buildErrorResponse(err instanceof Error ? err.message : 'Cover letter generation failed')
  }
}
