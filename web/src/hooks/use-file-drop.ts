import { type DragEvent, useEffect, useState } from 'react';

const hasFiles = ({ dataTransfer }: { dataTransfer: DataTransfer | null }) =>
  !!dataTransfer?.types.includes('Files');

/** A place on the page where a file can be dropped. Only the first of several is taken. */
export function useFileDrop(onFile: (file: File) => void, locked: boolean) {
  const [over, setOver] = useState(false);

  // The browser would open a file that misses the place, and everything typed would be lost.
  useEffect(() => {
    const refuse = (event: globalThis.DragEvent) => {
      if (event.dataTransfer && hasFiles(event) && !event.defaultPrevented) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'none';
      }
    };
    window.addEventListener('dragover', refuse);
    window.addEventListener('drop', refuse);
    return () => {
      window.removeEventListener('dragover', refuse);
      window.removeEventListener('drop', refuse);
    };
  }, []);

  return {
    over: over && !locked,
    dropProps: {
      onDragOver: (event: DragEvent) => {
        if (hasFiles(event) && !locked) {
          event.preventDefault();
          setOver(true);
        }
      },
      onDragLeave: () => setOver(false),
      onDrop: (event: DragEvent) => {
        setOver(false);
        const [file] = event.dataTransfer.files;
        if (file && !locked) {
          event.preventDefault();
          onFile(file);
        }
      },
    },
  };
}
