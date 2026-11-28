'use client';
import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { useFormBusy } from './interaction/action-form';
import { confirmDialog, type ConfirmInput } from './interaction/bus';

type Props = {
  /** Button text. Either `label` or children. */
  label?: string; children?: ReactNode;
  /** Text shown while the server is working, e.g. "Saving changes…". */
  pending?: string;
  className?: string; style?: CSSProperties;
  name?: string; value?: string;
  disabled?: boolean;
  /** Ask before doing it (cancel, remove, mark paid and so on). */
  confirm?: ConfirmInput;
};

/**
 * The one submit button used across the site. The moment it is pressed it disables itself, shows a
 * spinner and changes its text to the status. In a form with several buttons only the pressed one shows
 * the spinner; the rest are disabled until the server answers.
 */
export default function SubmitButton({ label, children, pending = 'Working…', className, style, name, value, disabled, confirm }: Props) {
  const ctx = useFormBusy();
  const status = useFormStatus();
  const ref = useRef<HTMLButtonElement>(null);
  const confirmed = useRef(false);
  const busy = ctx ? ctx.busy : status.pending;
  const sentName = ctx ? ctx.name : null, sentValue = ctx ? ctx.value : null;
  const mine = busy && (!name || !sentName || (sentName === name && sentValue === (value ?? '')));

  function onClick(e: MouseEvent<HTMLButtonElement>) {
    if (!confirm || confirmed.current) return;
    e.preventDefault();
    confirmDialog(confirm).then(yes => {
      const b = ref.current;
      if (!yes || !b?.form) return;
      confirmed.current = true;
      b.form.requestSubmit(b);
      confirmed.current = false;
    });
  }

  return (
    <button ref={ref} type="submit" name={name} value={value} style={style} onClick={onClick}
      className={`${className || ''} ${mine ? 'busy' : ''}`.trim()} disabled={busy || disabled} aria-busy={mine || undefined} data-pending={pending}>
      {mine && <span className="spinner" aria-hidden />}{mine ? pending : (children ?? label)}
    </button>
  );
}
