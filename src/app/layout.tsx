import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppHeader } from '@/components/ui/RulesDrawer';

const isNativeApk = process.env.NEXT_PUBLIC_NATIVE_APK === '1';

export const metadata: Metadata = {
  title: 'IMPOSTER — Offline Party Deduction',
  description:
    '100% offline Pass & Play social deduction party game. Zero internet, zero tracking, instant party fun.',
};

export const viewport: Viewport = isNativeApk
  ? {
      width: 'device-width',
      initialScale: 1,
      maximumScale: 1,
      userScalable: false,
      viewportFit: 'cover',
      themeColor: '#0F051E',
    }
  : {
      width: 'device-width',
      initialScale: 1,
      themeColor: '#0F051E',
    };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="dark"
      data-native-game={isNativeApk ? 'true' : 'false'}
    >
      <body
        className={`party-bg font-sans text-white antialiased selection:bg-purple-500/30 selection:text-white ${
          isNativeApk
            ? 'h-[100dvh] w-[100vw] overflow-hidden'
            : 'min-h-[100dvh] overflow-y-auto'
        }`}
      >
        {isNativeApk ? (
          <main className="mx-auto flex h-[100dvh] w-[100vw] max-w-4xl flex-col overflow-hidden px-3 py-2.5 sm:px-4 sm:py-4">
            {children}
          </main>
        ) : (
          <>
            <AppHeader />
            <main className="mx-auto min-h-[calc(100dvh-4rem)] w-full max-w-4xl px-4 py-6 sm:py-8">
              {children}
            </main>
          </>
        )}
      </body>
    </html>
  );
}
