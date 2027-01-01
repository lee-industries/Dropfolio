import { ClerkProvider } from '@clerk/nextjs';
import { Analytics } from '@vercel/analytics/next';
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Dropfolio · Sports cards. Made personal.', template: '%s · Dropfolio' },
  icons: { icon: '/brand/dropfolio-profile.jpg', apple: '/brand/dropfolio-profile.jpg' },
  description: 'Sports-card singles, curated collections, and highlights from the live table. Collect around the teams you love with Dropfolio.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#08090b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en">
    <body>
      <ClerkProvider
        signInUrl="/sign-in"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/onboarding"
        signUpFallbackRedirectUrl="/onboarding"
        signUpForceRedirectUrl="/onboarding"
        appearance={{ variables: { colorPrimary: '#f4d34d', colorBackground: '#111316', borderRadius: '0.75rem', fontFamily: 'inherit' } }}
      >
        {children}
      </ClerkProvider>
      <Analytics />
    </body>
  </html>;
}
