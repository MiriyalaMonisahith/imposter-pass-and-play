import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppHeader } from '@/components/ui/RulesDrawer';

export const metadata: Metadata = {
  title: 'IMPOSTER — Offline Party Deduction',
  description:
    '100% offline Pass & Play social deduction party game. Zero internet, zero tracking, instant party fun.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#020228',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="party-bg min-h-[100dvh] font-sans text-white antialiased selection:bg-cyan-500/30 selection:text-white">
        <AppHeader />
        <main className="mx-auto min-h-[calc(100dvh-4rem)] w-full max-w-4xl px-4 py-6 sm:py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
