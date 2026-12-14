import { NOT_EMBEDDABLE_LINKS } from '@/lib/not-embeddable';
import { absoluteUrl } from '@/lib/seo/structured-data';
import { BRAND_NAME } from '@/lib/site-config';
import { findToolByLink, type ToolLink } from '@/lib/tools-data';

export type EmbedToolLink = Exclude<ToolLink, (typeof NOT_EMBEDDABLE_LINKS)[number]>;

type EmbedConfig = {
  /** Iframe height in pixels. Longer results scroll inside the frame. */
  height: number;
  /** The name the tool passes to `useAnalytics`. */
  analyticsName: string;
};

export const EMBED_CONFIG: Record<EmbedToolLink, EmbedConfig> = {
  '/tools/sun-moon-rising-calculator': { height: 1100, analyticsName: 'sun-moon-rising' },
  '/tools/daily-compound-interest-calculator': { height: 1900, analyticsName: 'daily-compound-interest' },
  '/tools/indiana-child-support-calculator': { height: 1800, analyticsName: 'indiana-child-support' },
  '/tools/us-paycheck-calculator': { height: 1900, analyticsName: 'us-paycheck-calculator' },
  '/tools/generate-random-usernames': { height: 1100, analyticsName: 'random-usernames' },
  '/tools/generate-random-emails': { height: 1100, analyticsName: 'random-emails' },
  '/tools/generate-random-names': { height: 1200, analyticsName: 'random-names' },
  '/tools/generate-random-phone-numbers': { height: 1100, analyticsName: 'random-phone-numbers' },
  '/tools/generate-random-addresses': { height: 1100, analyticsName: 'random-addresses' },
  '/tools/generate-random-uuids': { height: 1000, analyticsName: 'random-uuids' },
  '/tools/generate-random-passwords': { height: 1100, analyticsName: 'random-passwords' },
  '/tools/generate-random-ip-addresses': { height: 1100, analyticsName: 'random-ip-addresses' },
  '/tools/cron-expression-generator': { height: 1200, analyticsName: 'cron-expression-generator' },
  '/tools/regex-tester': { height: 900, analyticsName: 'regex-tester' },
  '/tools/base64-encoder-decoder': { height: 900, analyticsName: 'base64-tool' },
  '/tools/json-formatter-validator': { height: 1350, analyticsName: 'json-formatter-validator' },
};

export function isEmbedToolLink(link: string): link is EmbedToolLink {
  return Object.hasOwn(EMBED_CONFIG, link);
}

/** `/tools/regex-tester` → `regex-tester`, the segment used by `/embed/[slug]`. */
export function embedSlug(link: EmbedToolLink): string {
  return link.replace('/tools/', '');
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/**
 * The HTML a site owner pastes: the tool in an iframe, then a credit link in the
 * host page itself, because links inside an iframe don't count for us.
 */
export function buildEmbedSnippet(link: EmbedToolLink): string {
  const name = escapeHtml(findToolByLink(link)?.name ?? BRAND_NAME);
  const title = `${name} by ${BRAND_NAME}`;
  const src = absoluteUrl(`/embed/${embedSlug(link)}`);
  const { height } = EMBED_CONFIG[link];

  return [
    `<iframe src="${src}" title="${title}" width="100%" height="${height}" style="border:1px solid #e4e4e7;border-radius:12px" loading="lazy" allow="clipboard-write"></iframe>`,
    `<p style="text-align:center;font-size:14px"><a href="${absoluteUrl(link)}" target="_blank" rel="noopener">${title}</a></p>`,
  ].join('\n');
}
