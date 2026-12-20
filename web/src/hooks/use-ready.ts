import { useSyncExternalStore } from 'react';

const neverChanges = () => () => {};

/** False in the HTML from the server, true once the page can react to clicks. */
export const useReady = () =>
  useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
