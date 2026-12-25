import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

export function Modal({
  title,
  children,
  locked = false,
  onCancel,
}: {
  title: string;
  children: ReactNode;
  locked?: boolean;
  onCancel?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    if (node && !node.open) node.showModal();
    return () => {
      node?.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${locked ? 'rest-modal' : ''}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onCancel?.();
      }}
    >
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
