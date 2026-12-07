const createMDX = require('@next/mdx')
const { withSentryConfig } = require('@sentry/nextjs')

const withMDX = createMDX({})

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],

  // Prevent the bundler from trying to inline Puppeteer's Chromium binaries
  // into the serverless function bundle. These packages are resolved from
  // node_modules at runtime; they must never be webpack-bundled.
  serverExternalPackages: ['puppeteer', 'puppeteer-core', '@sparticuz/chromium-min'],

  // ANTHROPIC_API_KEY has no NEXT_PUBLIC_ prefix so Next.js never exposes it
  // to the client bundle. No extra config needed — server-only by convention.

  // The Korean landing page was removed; send old /ko links to the English home.
  async redirects() {
    return [{ source: '/ko', destination: '/', permanent: true }]
  },

  async headers() {
    return [
      {
        // Firebase signInWithPopup polls window.closed on the OAuth popup.
        // The default COOP 'same-origin' blocks that cross-origin window access.
        // 'same-origin-allow-popups' permits it while still isolating the page.
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ]
  },
}

module.exports = withSentryConfig(withMDX(nextConfig), {
  org: 'auri-ri',
  project: 'javascript-nextjs',
  silent: !process.env.CI,
  hideSourceMaps: true,
  widenClientFileUpload: true,
  tunnelRoute: '/monitoring',
  webpack: {
    automaticVercelMonitors: true,
    treeshake: {
      removeDebugLogging: true,
    },
  },
})
