import type { ReactNode } from 'react';

import { EntryLink } from '@/components/feature/catalog/EntryBlocks';

/* Picture metadata, linked to its entry page if it has one. */
const MetadataLink = ({
  href,
  title,
  children,
}: {
  href: string | 0 | null | false;
  title?: string | null;
  children: ReactNode;
}) =>
  href ? (
    <EntryLink href={href} title={title ?? undefined}>
      {children}
    </EntryLink>
  ) : (
    children
  );

export default MetadataLink;
