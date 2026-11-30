import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
// Self-hosted font from node_modules. It is served from our own origin, so the
// Content-Security-Policy rule font-src 'self' still holds (no request to Google).
import '@fontsource-variable/plus-jakarta-sans';
import { AuthProvider } from '@/components/AuthProvider';
import { AppSplash } from '@/components/Loader';
import { Navbar } from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Attendify',
  description: 'Check in and out, request leave and review attendance.',
};

export const viewport: Viewport = {
  themeColor: '#121a2e',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-slate-900 antialiased">
        {/* Hidden until a keyboard user tabs to it. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow"
        >
          Skip to main content
        </a>
        <AuthProvider>
          <AppSplash />
          <Navbar />
          <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}