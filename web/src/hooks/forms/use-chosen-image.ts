import { useEffect, useRef, useState } from 'react';
import { imageProblem } from '@/lib/image-problem';

type ChosenImage = {
  /** Different for every choice, also when it is the same file again. */
  id: number;
  file: File;
  /** Shows the file on the page before it is sent. */
  url: string;
  checked: boolean;
  /** The code of what is wrong with it. */
  problem?: string;
};

/** The file an editor has chosen, checked before it is sent. */
export function useChosenImage() {
  const [image, setImage] = useState<ChosenImage>();
  const lastId = useRef(0);
  const url = image?.url;

  useEffect(
    () => () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    },
    [url],
  );

  const choose = async (file: File) => {
    lastId.current += 1;
    const chosen = {
      id: lastId.current,
      file,
      url: URL.createObjectURL(file),
    };
    setImage({ ...chosen, checked: false });
    const problem = await imageProblem(file, chosen.url);
    // Another file may have been chosen in the meantime.
    setImage((now) =>
      now?.id === chosen.id ? { ...chosen, checked: true, problem } : now,
    );
  };

  return { image, choose, cancel: () => setImage(undefined) };
}
