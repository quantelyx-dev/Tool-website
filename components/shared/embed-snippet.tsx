import { CodeIcon } from 'lucide-react';

import { EmbedCodeField } from '@/components/shared/embed-code-field';
import { buildEmbedSnippet, EMBED_CONFIG, isEmbedToolLink } from '@/lib/embed';
import { TOOL_GROUPS } from '@/lib/tools-data';
import { cn } from '@/lib/utils';

/** "Embed this calculator" disclosure. Renders nothing for tools that can't be embedded. */
export function EmbedSnippet({ toolLink }: { toolLink: string }) {
  if (!isEmbedToolLink(toolLink)) return null;

  const isCalculator = TOOL_GROUPS.some(
    group => group.type === 'calculator' && group.tools.some(tool => tool.link === toolLink),
  );
  const noun = isCalculator ? 'calculator' : 'tool';

  return (
    <details data-slot='embed-snippet' className={cn('mx-auto mt-8 max-w-3xl rounded-lg border border-border/60')}>
      <summary
        className={cn(
          'flex cursor-pointer items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold',
          'outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        )}>
        <CodeIcon className={cn('size-4')} aria-hidden />
        Embed this {noun}
      </summary>
      <div className={cn('border-t border-border/60 px-4 py-4')}>
        <p id='embed-code-help' className={cn('mb-3 text-sm text-muted-foreground')}>
          Free to use on your website or blog. Paste this HTML where you want the {noun} to
          appear, and please keep the credit link.
        </p>
        <EmbedCodeField
          code={buildEmbedSnippet(toolLink)}
          label={`HTML code to embed this ${noun}`}
          analyticsName={EMBED_CONFIG[toolLink].analyticsName}
        />
      </div>
    </details>
  );
}
