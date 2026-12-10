import Link from 'next/link';
import { Fragment } from 'react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { JsonLd } from '@/lib/seo/json-ld';
import { breadcrumbJsonLd } from '@/lib/seo/structured-data';
import { cn } from '@/lib/utils';

type PageBreadcrumbItem = {
  label: string;
  href?: string;
};

type PageBreadcrumbProps = {
  items: readonly [PageBreadcrumbItem, ...PageBreadcrumbItem[]];
  className?: string;
  showHome?: boolean;
};

export function PageBreadcrumb({
  items,
  className,
  showHome = true,
}: PageBreadcrumbProps) {
  return (
    <>
      {/* Built from the same items as the visible trail, so the two cannot drift. */}
      {showHome ? (
        <JsonLd
          data={breadcrumbJsonLd(
            items.map(item => ({ name: item.label, href: item.href })),
          )}
        />
      ) : null}
      <Breadcrumb className={cn('my-4', className)}>
        <BreadcrumbList>
          {showHome ? (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href='/'>Home</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </>
          ) : null}

          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <Fragment key={`${item.label}-${index}`}>
                <BreadcrumbItem>
                  {isLast || !item.href ? (
                    <BreadcrumbPage>{item.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={item.href}>{item.label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!isLast ? <BreadcrumbSeparator /> : null}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </>
  );
}
