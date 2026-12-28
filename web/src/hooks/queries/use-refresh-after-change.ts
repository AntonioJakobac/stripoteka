import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useRatingChanges } from './use-ratings';
import { useShelfChanges } from './use-shelves';

/** For a page that only the server can put together: loads it again when it is older than a change. */
export function useRefreshAfterChange(asOf: number) {
  const router = useRouter();
  const changes = [
    ...Object.values(useShelfChanges()),
    ...Object.values(useRatingChanges()),
  ];
  const isOld = changes.some((change) => change.asOf >= asOf);

  useEffect(() => {
    if (isOld) {
      router.refresh();
    }
  }, [isOld, asOf, router]);
}
