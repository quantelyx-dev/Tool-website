import { ToolBlogPromo } from '@/components/blog/tool-blog-promo';
import { EmbedSnippet } from '@/components/shared/embed-snippet';
import type { ToolFaq } from '@/components/shared/faq-list';
import { ToolContentSection } from '@/components/shared/tool-content-section';
import { ToolDisclaimer } from '@/components/shared/tool-disclaimer';
import { ToolFaqSection } from '@/components/shared/tool-faq-section';
import { JsonLd } from '@/lib/seo/json-ld';
import { webApplicationJsonLd } from '@/lib/seo/structured-data';
import { getToolContent } from '@/lib/tool-content';

type ToolPageDetailsProps = {
  toolLink: string;
  faqs: ToolFaq[];
};

/** Everything below the interactive tool: notice, explainer, guide promo, and FAQ. */
export function ToolPageDetails({ toolLink, faqs }: ToolPageDetailsProps) {
  const content = getToolContent(toolLink);
  // Null for tools that are not in the registry (the hidden, noindex generators).
  const webApplication = webApplicationJsonLd(toolLink);

  return (
    <>
      {webApplication ? <JsonLd data={webApplication} /> : null}
      <EmbedSnippet toolLink={toolLink} />
      {content?.disclaimer ? (
        <ToolDisclaimer toolLink={toolLink} variant={content.disclaimer} />
      ) : null}
      {content ? <ToolContentSection content={content} /> : null}
      <ToolBlogPromo toolLink={toolLink} />
      <ToolFaqSection faqs={faqs} />
    </>
  );
}
