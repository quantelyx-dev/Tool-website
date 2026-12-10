import type { BlogPost } from '@/lib/blogs/types';
import {
  AUTHOR,
  BRAND_NAME,
  OWNER,
  SOCIAL_LINKS,
  siteUrl,
} from '@/lib/site-config';
import {
  buildSeoDescription,
  SEO_ARTICLE_HEADLINE_MAX,
  toIsoDate,
  truncateForSeo,
} from '@/lib/seo/metadata';
import { TOOL_GROUPS } from '@/lib/tools-data';
import type { ToolEntry } from '@/lib/types';

/** One JSON-LD node, ready to pass to `<JsonLd data={...} />`. */
export type JsonLdNode = Record<string, unknown>;

export type BreadcrumbEntry = {
  name: string;
  /** Site path such as `/blog`. The last entry is the current page and needs none. */
  href?: string;
};

const SCHEMA_CONTEXT = 'https://schema.org';

/** Short brand alias for search and AI engines; it is not shown in the UI. */
const BRAND_ALTERNATE_NAME = 'ToolCalcs';

/** Stable ids let separate JSON-LD blocks on a page refer to the same entities. */
export const ORGANIZATION_ID = `${siteUrl}/#organization`;
export const WEBSITE_ID = `${siteUrl}/#website`;

/** Same one-line description as the homepage meta description and /llms.txt. */
export const SITE_DESCRIPTION = `${BRAND_NAME} is a free collection of online tools and calculators operated by ${OWNER.name}. Generate test data, run finance and developer calculations, and more, with no sign-up.`;

export function absoluteUrl(path: string): string {
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

/** The brand's logo image, which is the same file the site uses as its icon. */
const LOGO = {
  '@type': 'ImageObject',
  url: absoluteUrl('/icon.png'),
} as const;

/** Reference to the brand organization from other blocks. */
const organizationRef = { '@type': 'Organization', '@id': ORGANIZATION_ID } as const;

/** Only profile URLs that exist in `SOCIAL_LINKS`; none are invented. */
function socialProfileUrls(): string[] {
  return Object.values(SOCIAL_LINKS).filter(Boolean);
}

export function organizationJsonLd(): JsonLdNode {
  const sameAs = socialProfileUrls();

  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: BRAND_NAME,
    alternateName: BRAND_ALTERNATE_NAME,
    url: siteUrl,
    logo: LOGO,
    description: SITE_DESCRIPTION,
    parentOrganization: { '@type': 'Organization', name: OWNER.name },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function websiteJsonLd(): JsonLdNode {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: BRAND_NAME,
    alternateName: BRAND_ALTERNATE_NAME,
    url: siteUrl,
    description: SITE_DESCRIPTION,
    inLanguage: 'en',
    publisher: organizationRef,
  };
}

/** schema.org `applicationCategory` per tool group in `TOOL_GROUPS`. */
const APPLICATION_CATEGORY: Record<string, string> = {
  calculator: 'UtilitiesApplication',
  data: 'DeveloperApplication',
  audio: 'MultimediaApplication',
  developer: 'DeveloperApplication',
};
const DEFAULT_APPLICATION_CATEGORY = 'UtilitiesApplication';

/** Returns the registry entry and its group's category, or undefined for unlisted (hidden) tools. */
function findToolWithCategory(
  link: string,
): { tool: ToolEntry; category: string } | undefined {
  for (const group of TOOL_GROUPS) {
    const tool = group.tools.find((entry) => entry.link === link);
    if (tool) {
      return {
        tool,
        category: APPLICATION_CATEGORY[group.type] ?? DEFAULT_APPLICATION_CATEGORY,
      };
    }
  }
  return undefined;
}

/** Returns null for tools that are not in the registry, such as the hidden generators. */
export function webApplicationJsonLd(toolLink: string): JsonLdNode | null {
  const found = findToolWithCategory(toolLink);
  if (!found) return null;

  const { tool, category } = found;

  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'WebApplication',
    name: tool.name,
    url: absoluteUrl(tool.link),
    description: tool.description,
    applicationCategory: category,
    operatingSystem: 'Any',
    browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isAccessibleForFree: true,
    inLanguage: 'en',
    dateModified: tool.updatedAt,
    isPartOf: { '@type': 'WebSite', '@id': WEBSITE_ID },
    publisher: organizationRef,
  };
}

/** Builds the trail from `Home` down, so it always matches the visible breadcrumb. */
export function breadcrumbJsonLd(entries: readonly BreadcrumbEntry[]): JsonLdNode {
  const trail: BreadcrumbEntry[] = [{ name: 'Home', href: '/' }, ...entries];

  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      // The current page is the last entry and may omit its URL.
      ...(entry.href ? { item: absoluteUrl(entry.href) } : {}),
    })),
  };
}

export function blogPostingJsonLd(post: BlogPost): JsonLdNode {
  const url = absoluteUrl(`/blog/${post.slug}`);

  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'BlogPosting',
    // The post's generated social card (see app/blog/[slug]/opengraph-image.tsx).
    image: `${url}/opengraph-image/card`,
    headline: truncateForSeo(post.title, SEO_ARTICLE_HEADLINE_MAX),
    description: buildSeoDescription(post.excerpt),
    datePublished: toIsoDate(post.publishedAt),
    dateModified: toIsoDate(post.updatedAt),
    author: {
      '@type': AUTHOR.type,
      name: AUTHOR.name,
      url: absoluteUrl(AUTHOR.path),
    },
    publisher: {
      ...organizationRef,
      name: BRAND_NAME,
      url: siteUrl,
      logo: LOGO,
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
    keywords: post.keywords.join(', '),
    inLanguage: 'en-US',
    isAccessibleForFree: true,
  };
}

type BlogCollectionInput = {
  name: string;
  description: string;
  path: string;
  posts: readonly BlogPost[];
};

/** The /blog index: a Blog whose entries are the posts listed on the page. */
export function blogCollectionJsonLd(input: BlogCollectionInput): JsonLdNode {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Blog',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', '@id': WEBSITE_ID },
    publisher: organizationRef,
    blogPost: input.posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: truncateForSeo(post.title, SEO_ARTICLE_HEADLINE_MAX),
      url: absoluteUrl(`/blog/${post.slug}`),
      datePublished: toIsoDate(post.publishedAt),
      dateModified: toIsoDate(post.updatedAt),
    })),
  };
}

type AboutPageInput = {
  name: string;
  description: string;
  path: string;
};

export function aboutPageJsonLd(input: AboutPageInput): JsonLdNode {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'AboutPage',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', '@id': WEBSITE_ID },
    mainEntity: organizationRef,
  };
}
