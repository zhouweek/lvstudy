import { useEffect } from 'react';

const isEditor = (node: Element | null): node is HTMLInputElement | HTMLTextAreaElement =>
  (node instanceof HTMLTextAreaElement && !node.readOnly && !node.disabled) ||
  (node instanceof HTMLInputElement &&
    !node.readOnly &&
    !node.disabled &&
    ![
      'button',
      'submit',
      'reset',
      'checkbox',
      'radio',
      'file',
      'range',
      'color',
      'hidden',
    ].includes(node.type));

// Safari moves/resizes the visual viewport for the keyboard without reliably resizing layout.
// Keep this UI-only: it never changes learning state, grades, focus values or health timing.
export function useViewport() {
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    let frame = 0;
    let width = window.innerWidth;
    let baseline = Math.max(window.innerHeight, root.clientHeight);
    const measure = () => {
      frame = 0;
      const layoutHeight = Math.max(window.innerHeight, root.clientHeight);
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.offsetTop ?? 0;
      const scale = viewport?.scale ?? 1;
      const editor = isEditor(document.activeElement) ? document.activeElement : null;
      const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
      // Rotation / Split View changes the width; discard the previous orientation's baseline.
      if (Math.abs(width - window.innerWidth) > 1) {
        width = window.innerWidth;
        baseline = layoutHeight;
      } else if (!editor) baseline = layoutHeight;
      else baseline = Math.max(baseline, layoutHeight);
      const keyboard = !!editor && touch && scale <= 1.05 && baseline - height > 140;
      root.style.setProperty('--visible-height', `${height}px`);
      root.style.setProperty('--visible-top', `${top}px`);
      root.style.setProperty(
        '--visible-bottom-gap',
        `${Math.max(0, window.innerHeight - top - height)}px`,
      );
      root.dataset.keyboardOpen = String(keyboard);
      if (keyboard && editor) {
        const rect = editor.getBoundingClientRect();
        const safeTop = top + 24;
        const safeBottom = top + height - 100;
        const delta =
          rect.top < safeTop || rect.height > safeBottom - safeTop
            ? rect.top - safeTop
            : rect.bottom > safeBottom
              ? rect.bottom - safeBottom
              : 0;
        if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'auto' });
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    document.addEventListener('focusin', schedule);
    document.addEventListener('focusout', schedule);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      document.removeEventListener('focusin', schedule);
      document.removeEventListener('focusout', schedule);
      for (const key of ['--visible-height', '--visible-top', '--visible-bottom-gap'])
        root.style.removeProperty(key);
      delete root.dataset.keyboardOpen;
    };
  }, []);
}

export function finishInput() {
  if (isEditor(document.activeElement)) document.activeElement.blur();
}
