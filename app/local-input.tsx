'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { displayDate, parseDate, parseTime } from '../lib/input-format';

export function LocalInput({ kind, value, onChange, required = false, name, className }: {
  kind: 'date' | 'time'; value: string; onChange: (value: string) => void;
  required?: boolean; name?: string; className?: string;
}) {
  const display = (value: string) => kind === 'date' ? displayDate(value) : value;
  const [draft, setDraft] = useState(display(value));
  const [touched, setTouched] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (value) {
      setDraft(kind === 'date' ? displayDate(value) : value);
      field.current?.setCustomValidity('');
    }
  }, [value, kind]);
  const parsed = kind === 'date' ? parseDate(draft) : parseTime(draft);
  const invalid = !!draft && !parsed;
  return <span className="local-input">
    <span className={'local-input-control ' + (className || '')}>
    <input ref={field} type="text" inputMode="text"
      name={name} required={required} value={draft} placeholder={kind === 'date' ? 'dd-mm-jjjj' : 'uu:mm'}
      aria-invalid={touched && invalid || undefined} maxLength={kind === 'date' ? 10 : 5}
      onBlur={() => setTouched(true)} onChange={event => {
        const next = event.target.value;
        setDraft(next);
        const result = kind === 'date' ? parseDate(next) : parseTime(next);
        event.target.setCustomValidity(next && !result ? (kind === 'date' ? 'Gebruik een geldige datum: dd-mm-jjjj.' : 'Gebruik een tijd van 00:00 tot 23:59.') : '');
        onChange(result);
      }} />
    {kind === 'date' && <><button type="button" className="date-picker-button" aria-label="Datum kiezen in kalender" onClick={() => {
      try { picker.current?.showPicker(); } catch { field.current?.focus(); }
    }}><CalendarDays aria-hidden="true" /></button><input ref={picker} className="native-date-picker" type="date" aria-hidden="true" tabIndex={-1} value={value} onChange={event => {
      if (event.target.value) { setDraft(displayDate(event.target.value)); onChange(event.target.value); setTouched(false); }
    }} /></>}
    </span>
    {touched && invalid && <small className="input-error">{kind === 'date' ? 'Gebruik dd-mm-jjjj, bijvoorbeeld 14-12-2026.' : 'Gebruik uu:mm, bijvoorbeeld 15:00.'}</small>}
  </span>;
}
