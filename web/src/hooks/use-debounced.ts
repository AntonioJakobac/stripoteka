import { useEffect, useState } from 'react';

/** The value once it stops changing, so that typing does not send a request for every letter. */
export function useDebounced<Value>(value: Value, ms = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
