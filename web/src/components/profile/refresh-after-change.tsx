'use client';

import { useRefreshAfterChange } from '@/hooks/queries/use-shelves';

/** Draws nothing. See the hook. */
export function RefreshAfterChange({ at }: { at: number }) {
  useRefreshAfterChange(at);
  return null;
}
