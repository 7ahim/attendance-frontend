import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';

// Baked in at build time. This is the ONLY place the frontend learns where the backend is.
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
const apiOrigin = new URL(apiUrl).origin;

// Content-Security-Policy: the browser may only load/connect to the places listed here.
const csp = [
  "default-src 'self'", // anything not listed below may only come from our own origin
  // Next.js injects small inline scripts for hydration. Without a per-request nonce
  // (which needs middleware) 'unsafe-inline' is required. 'unsafe-eval' is dev-only (hot reload).
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'", // Tailwind output is a file; Next may add inline styles
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}${isDev ? ' ws:' : ''}`, // fetch() may only call us and the backend
  "object-src 'none'", // no Flash/plugins
  "base-uri 'self'", // an injected <base> tag cannot redirect relative URLs
  "form-action 'self'", // forms cannot post to other sites
  "frame-ancestors 'none'", // nobody may embed this site in an iframe (clickjacking)
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  // Older browsers ignore frame-ancestors, so also send X-Frame-Options: no framing.
  { key: 'X-Frame-Options', value: 'DENY' },
  // The browser must trust the declared Content-Type and not guess (blocks MIME sniffing attacks).
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Do not leak full URLs to other sites; send only the origin on cross-site requests.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Switch off browser features this app never uses.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // Force HTTPS for a year (browsers ignore this header over plain http, e.g. localhost).
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];

const nextConfig: NextConfig = {
  output: 'standalone', // small self-contained server for the Docker image
  reactStrictMode: true,
  poweredByHeader: false, // do not advertise "X-Powered-By: Next.js"
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
