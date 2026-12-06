import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

/**
 * Modal dialog built on the native <dialog> element (focus trap, Escape and
 * inert background are provided by the browser).
 */
export function Dialog(props: {
  labelledBy: string;
  onClose: () => void;
  class?: string;
  children: ComponentChildren;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      class={`dialog ${props.class ?? ''}`}
      aria-labelledby={props.labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        props.onClose();
      }}
      onClick={(e) => {
        // Click on the backdrop (outside the content) closes the dialog.
        if (e.target === ref.current) props.onClose();
      }}
    >
      <div class="dialog-content">{props.children}</div>
    </dialog>
  );
}

export function ConfirmDialog(props: {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog labelledBy="confirm-title" onClose={props.onCancel} class="dialog-small">
      <h2 id="confirm-title" class="dialog-title">
        {props.title}
      </h2>
      <p>{props.body}</p>
      <div class="dialog-actions">
        <button type="button" class="button button-danger" onClick={props.onConfirm}>
          {props.confirmLabel}
        </button>
        <button type="button" class="button button-secondary" onClick={props.onCancel} autoFocus>
          {props.cancelLabel}
        </button>
      </div>
    </Dialog>
  );
}
