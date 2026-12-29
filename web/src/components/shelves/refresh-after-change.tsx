'use client';

import { useRefreshAfterChange } from '@/hooks/queries/use-refresh-after-change';

/** Draws nothing. See the hook. */
export function RefreshAfterChange({ asOf }: { asOf: number }) {
  useRefreshAfterChange(asOf);
  return null;
}
