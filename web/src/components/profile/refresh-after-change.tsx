'use client';

import { useRefreshAfterChange } from '@/hooks/queries/use-shelves';

/** Draws nothing. See the hook. */
export function RefreshAfterChange({ asOf }: { asOf: number }) {
  useRefreshAfterChange(asOf);
  return null;
}
