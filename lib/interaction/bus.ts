// Small event bus shared by every interactive component on the site. No state library needed:
// components fire events on window and the single <InteractionRoot> in app/layout.tsx renders them.

export type ToastKind = 'success' | 'error' | 'info';
export type ToastInput = { kind: ToastKind; message: string; action?: { label: string; run: () => void } };
export type ConfirmInput = { title: string; body?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean };

const fire = (name: string, detail: unknown) => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(name, { detail })); };

/** Show a toast. Errors stay until closed; success and info toasts close by themselves. */
export const toast = (t: ToastInput) => fire('tmx:toast', t);
/** Read a message to screen-reader users without showing anything. */
export const announce = (message: string, urgent = false) => fire('tmx:announce', { message, urgent });
/** Ask the person to confirm. Resolves true only when they press the confirm button. */
export const confirmDialog = (c: ConfirmInput) => new Promise<boolean>(resolve => fire('tmx:confirm', { ...c, resolve }));

// ── Unsaved-changes registry ──
const dirty = new Set<string>();
export const setDirty = (id: string, on: boolean) => { on ? dirty.add(id) : dirty.delete(id); };
export const hasUnsaved = () => dirty.size > 0;
export const clearUnsaved = () => dirty.clear();

// ── "A form was just submitted" marker, so the page that follows can toast its result ──
let submittedAt = 0;
export const markSubmitted = () => { submittedAt = Date.now(); };
export const takeSubmitted = () => { const recent = Date.now() - submittedAt < 60_000; submittedAt = 0; return recent; };

// ── Navigation progress ──
export const navStart = () => fire('tmx:nav', 'start');

export const fileSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
