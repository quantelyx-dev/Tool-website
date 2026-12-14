'use client';

import { CopyIcon } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAnalytics } from '@/hooks/use-analytics';
import { cn } from '@/lib/utils';

type EmbedCodeFieldProps = {
  code: string;
  label: string;
  analyticsName: string;
};

export function EmbedCodeField({ code, label, analyticsName }: EmbedCodeFieldProps) {
  const { onCopy } = useAnalytics(analyticsName);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      onCopy('embed_code');
      toast.success('Embed code copied');
    } catch {
      toast.error('Could not copy to the clipboard');
    }
  }

  return (
    <div className={cn('flex flex-col items-start gap-3')}>
      <Textarea
        readOnly
        value={code}
        rows={6}
        spellCheck={false}
        aria-label={label}
        aria-describedby='embed-code-help'
        onFocus={event => event.currentTarget.select()}
        className={cn('field-sizing-fixed resize-none break-all font-mono text-xs md:text-xs')}
      />
      <Button type='button' variant='outline' size='sm' onClick={handleCopy}>
        <CopyIcon aria-hidden />
        Copy embed code
      </Button>
    </div>
  );
}
