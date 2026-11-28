'use client';
import { useRef, useState } from 'react';
import { useFormBusy } from './action-form';
import { fileSize } from './bus';

type Props = { name: string; accept: string; maxMB?: number; required?: boolean; what?: string };

/**
 * File picker that always says what is happening: the chosen file's name and size, a clear refusal for
 * the wrong type or size (before anything is sent), and an honest "uploading" state while the form is sent.
 * The bar has no percentage because the browser is not told one for this kind of upload; the result
 * (saved or refused) comes from the server and is shown as a message when it answers.
 */
export default function FileField({ name, accept, maxMB = 5, required, what = 'file' }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const form = useFormBusy();
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [error, setError] = useState('');
  const allowed = accept.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);

  function onChange() {
    const f = input.current?.files?.[0];
    setError('');
    if (!f) { setFile(null); return; }
    const ext = '.' + (f.name.split('.').pop() || '').toLowerCase();
    const bad = !allowed.includes(ext) ? `"${f.name}" is not an accepted type. Please choose one of: ${allowed.join(', ')}.`
      : f.size > maxMB * 1024 * 1024 ? `"${f.name}" is ${fileSize(f.size)}. The limit is ${maxMB} MB. Please choose a smaller file.`
      : f.size === 0 ? `"${f.name}" is empty. Please choose another file.` : '';
    if (bad) { input.current!.value = ''; setFile(null); setError(bad); return; }
    setFile({ name: f.name, size: f.size });
  }
  function remove() { if (input.current) input.current.value = ''; setFile(null); setError(''); input.current?.focus(); }
  const sending = !!form?.busy && !!file;

  return (
    <span className="filefield">
      <input ref={input} type="file" name={name} accept={accept} required={required} onChange={onChange} aria-describedby={`${name}-status`} />
      <span id={`${name}-status`} className="filestatus" role="status">
        {error && <span className="fileerror" role="alert">{error}</span>}
        {file && !sending && <span><b>{file.name}</b> · {fileSize(file.size)} · ready to send
          {' '}<button type="button" className="ghost sm" onClick={remove}>Remove</button></span>}
        {sending && <span><span className="spinner" aria-hidden /> Uploading <b>{file!.name}</b> ({fileSize(file!.size)}) and checking it. On a slow connection this can take a minute. Please keep this page open.
          <span className="indet" aria-hidden><i /></span></span>}
        {!file && !error && <span className="muted">No {what} chosen yet.</span>}
      </span>
    </span>
  );
}
