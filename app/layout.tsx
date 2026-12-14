import type { Metadata } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';
import { GoogleAnalytics } from '@/components/google-analytics';
import './globals.css';
import { cn } from '@/lib/utils';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { ThemeProvider } from '@/components/theme-provider';
import { HideOnEmbed } from '@/components/hide-on-embed';
import { ConsentManager } from '@/components/consent/consent-manager';
import { Toaster } from '@/components/lazy-toaster';
import { JsonLd } from '@/lib/seo/json-ld';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo/structured-data';
import { siteUrl, BRAND_NAME } from '@/lib/site-config';

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '';
const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID ?? '';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

// Only the tool result panels render `font-mono`, so preloading Geist Mono in
// every document head just competes with Inter for critical-path bandwidth.
// The @font-face stays registered and swaps in on the pages that use it.
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND_NAME} — Free Online Tools & Calculators`,
    template: `%s | ${BRAND_NAME}`,
  },
  description:
    'Free online tools and calculators for developers and everyday tasks. Generate test data, calculate finances, and explore astrology — fast, private, no sign-up.',
  keywords: ['online tools', 'free calculators', 'developer tools', 'test data generator', 'toolcalcs'],
  openGraph: {
    siteName: BRAND_NAME,
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang='en'
      suppressHydrationWarning
      className={cn(
        'h-full',
        'antialiased',
        geistMono.variable,
        'font-sans',
        inter.variable,
      )}>
      <body className='min-h-full flex flex-col'>
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        <ThemeProvider
          attribute='class'
          defaultTheme='system'
          enableSystem
          disableTransitionOnChange>
          <HideOnEmbed>
            <Navbar />
          </HideOnEmbed>
          {children}
          <HideOnEmbed>
            <Footer />
          </HideOnEmbed>
          <Toaster />
        </ThemeProvider>
        <HideOnEmbed>
          <ConsentManager clarityProjectId={CLARITY_PROJECT_ID} />
        </HideOnEmbed>
      </body>
      {GA_ID && <GoogleAnalytics gaId={GA_ID} />}
    </html>
  );
}
