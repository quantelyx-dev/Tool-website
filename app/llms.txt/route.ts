import { BLOG_POSTS } from '@/lib/blogs';
import { SITE_DESCRIPTION, absoluteUrl } from '@/lib/seo/structured-data';
import { BRAND_NAME } from '@/lib/site-config';
import { TOOL_GROUPS, formatCategoryLabel } from '@/lib/tools-data';

/** Built from the tool registry at build time, so it never lists a tool the site does not have. */
export const dynamic = 'force-static';

function buildToolSections(): string[] {
  return TOOL_GROUPS.map(group => {
    const lines = group.tools.map(
      tool => `- [${tool.name}](${absoluteUrl(tool.link)}): ${tool.description}`,
    );
    return [`## ${formatCategoryLabel(group.type)} tools`, ...lines].join('\n');
  });
}

export function GET() {
  const sections = [
    `# ${BRAND_NAME}`,
    `> ${SITE_DESCRIPTION}`,
    ...buildToolSections(),
    [
      '## Guides and site information',
      `- [Blog](${absoluteUrl('/blog')}): ${BLOG_POSTS.length} guides that explain how each tool works and how to use it.`,
      `- [About](${absoluteUrl('/about')}): who runs the site, how the tools are built and checked, and how to get in touch.`,
    ].join('\n'),
  ];

  return new Response(`${sections.join('\n\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
