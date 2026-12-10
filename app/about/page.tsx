import type { Metadata } from 'next';
import { AboutContent } from '@/components/about/about-content';
import { PageBreadcrumb } from '@/components/shared/page-breadcrumb';
import { JsonLd } from '@/lib/seo/json-ld';
import { createPageMetadata } from '@/lib/seo/metadata';
import { aboutPageJsonLd } from '@/lib/seo/structured-data';
import { BRAND_NAME, OWNER } from '@/lib/site-config';
import { cn } from '@/lib/utils';

const ABOUT_DESCRIPTION = `${BRAND_NAME} is a free tools and calculators website operated by ${OWNER.name}. Why it exists, how its tools are checked, and how to get in touch.`;

export const metadata: Metadata = createPageMetadata({
  title: 'About Us',
  description: ABOUT_DESCRIPTION,
  path: '/about',
  keywords: ['about toolcalcs', 'free online tools', 'developer utilities'],
});

export default function AboutPage() {
  return (
    <main className={cn('flex-1')}>
      <JsonLd
        data={aboutPageJsonLd({
          name: 'About Us',
          description: ABOUT_DESCRIPTION,
          path: '/about',
        })}
      />
      <div className={cn('container mx-auto max-w-5xl', 'px-4 pb-20 sm:px-6')}>
        <PageBreadcrumb items={[{ label: 'About Us' }]} />
        <AboutContent />
      </div>
    </main>
  );
}
