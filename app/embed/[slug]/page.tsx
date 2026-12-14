import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { EmbedTool } from '@/components/embed/embed-tool';
import { ToolDisclaimer } from '@/components/shared/tool-disclaimer';
import { EMBED_CONFIG, embedSlug, isEmbedToolLink, type EmbedToolLink } from '@/lib/embed';
import { createPageMetadata } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/seo/structured-data';
import { BRAND_NAME } from '@/lib/site-config';
import { getToolContent } from '@/lib/tool-content';
import { findToolByLink } from '@/lib/tools-data';
import { cn } from '@/lib/utils';

export const dynamicParams = false;

export function generateStaticParams() {
  return (Object.keys(EMBED_CONFIG) as EmbedToolLink[]).map(link => ({ slug: embedSlug(link) }));
}

export async function generateMetadata({ params }: PageProps<'/embed/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const tool = findToolByLink(`/tools/${slug}`);
  if (!tool) return {};

  const metadata = createPageMetadata({
    title: tool.name,
    description: tool.description,
    path: tool.link,
    noindex: true,
  });

  // A canonical or og:url naming the tool page would contradict `noindex`, and search
  // engines could then apply the noindex to the page we want ranked.
  return {
    ...metadata,
    alternates: undefined,
    openGraph: { ...metadata.openGraph, url: undefined },
  };
}

export default async function EmbedPage({ params }: PageProps<'/embed/[slug]'>) {
  const { slug } = await params;
  const link = `/tools/${slug}`;
  if (!isEmbedToolLink(link)) notFound();

  const disclaimer = getToolContent(link)?.disclaimer;

  return (
    <main className={cn('flex-1')}>
      <div className={cn('container mx-auto max-w-6xl px-4 py-4 sm:px-6')}>
        <EmbedTool link={link} />
        {disclaimer ? <ToolDisclaimer toolLink={link} variant={disclaimer} /> : null}
        <p className={cn('mt-6 text-center text-xs text-muted-foreground')}>
          Powered by{' '}
          <a
            href={absoluteUrl(link)}
            target='_blank'
            rel='noopener'
            className={cn('font-medium underline underline-offset-2 hover:text-foreground')}>
            {BRAND_NAME}
          </a>
        </p>
      </div>
    </main>
  );
}
