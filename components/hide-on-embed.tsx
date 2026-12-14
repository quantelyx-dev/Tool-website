'use client';

import { usePathname } from 'next/navigation';

/** Keeps site navigation and the cookie banner out of pages framed on other sites. */
export function HideOnEmbed({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith('/embed/') ? null : children;
}
