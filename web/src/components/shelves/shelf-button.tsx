import type { ComponentProps } from 'react';
import { useReady } from '@/hooks/use-ready';

type Props = Omit<ComponentProps<'button'>, 'type' | 'disabled' | 'onClick'> & {
  on: boolean;
  waiting: boolean;
  onToggle: () => void;
};

const colors = {
  on: 'bg-petrol text-white',
  off: 'bg-white text-petrol',
};

export function ShelfButton({
  on,
  waiting,
  onToggle,
  className = '',
  ...button
}: Props) {
  const ready = useReady();

  return (
    <button
      {...button}
      type="button"
      aria-pressed={on}
      disabled={!ready}
      // `disabled` would take the focus away from someone who uses the keyboard.
      aria-disabled={waiting}
      onClick={() => !waiting && onToggle()}
      className={`rounded-control border border-petrol font-extrabold transition-[filter] duration-150 enabled:cursor-pointer enabled:hover:brightness-108 enabled:active:brightness-94 disabled:opacity-60 aria-disabled:cursor-default aria-disabled:opacity-60 motion-reduce:transition-none ${on ? colors.on : colors.off} ${className}`}
    />
  );
}
