import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Dropfolio · Curated card drops', template: '%s · Dropfolio' },
  description: 'Curated Pokémon and sports card sets. Take the whole set at one flat price, pull a mystery card if it goes unclaimed, or shop singles.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b0c10' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en">
    <body>{children}</body>
  </html>;
}
