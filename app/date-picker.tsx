'use client';

import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { add, format, key, labels, monthStart } from '../lib/calendar';
import { calendarDays, moveDate, shiftDateMonth } from '../lib/date-picker';

export function DatePicker({ value, onChange, onClose, anchor, shortcuts = false, allowClear = false, markedDays = [] }: {
  value: string; onChange: (day: string) => void; onClose: (restoreFocus?: boolean) => void;
  anchor: RefObject<HTMLElement | null>; shortcuts?: boolean; allowClear?: boolean; markedDays?: string[];
}) {
  const today = key(new Date());
  const [month, setMonth] = useState(monthStart(value || today));
  const [focused, setFocused] = useState(value || today);
  const [mode, setMode] = useState<'days' | 'months' | 'years'>('days');
  const root = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const heading = useId();
  const year = Number(month.slice(0, 4));
  const yearsStart = Math.floor(year / 12) * 12;
  const cells = calendarDays(month);
  const marked = new Set(markedDays);
  const choose = (day: string) => { onChange(day); onClose(true); };

  useLayoutEffect(() => {
    const popup = root.current;
    if (!popup) return;
    popup.showPopover?.();
    const position = () => {
      const target = anchor.current?.getBoundingClientRect();
      if (!target) return;
      const bounds = popup.getBoundingClientRect();
      popup.style.left = Math.max(12, Math.min(target.left, window.innerWidth - bounds.width - 12)) + 'px';
      const below = target.bottom + 8;
      popup.style.top = Math.max(12, below + bounds.height <= window.innerHeight - 12 ? below : Math.min(target.top - bounds.height - 8, window.innerHeight - bounds.height - 12)) + 'px';
    };
    position();
    const outside = (event: Event) => {
      const target = event.target as Node;
      if (!popup.contains(target) && !anchor.current?.contains(target)) closeRef.current(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeRef.current(true); }
    };
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape, true);
    const observer = new ResizeObserver(position);
    observer.observe(popup);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape, true);
      popup.hidePopover?.();
    };
  }, [anchor]);

  useLayoutEffect(() => {
    if (mode === 'days') root.current?.querySelector<HTMLElement>('[data-day="' + focused + '"]')?.focus({ preventScroll: true });
    else root.current?.querySelector<HTMLElement>('.date-picker-options button[aria-pressed=true], .date-picker-options button')?.focus({ preventScroll: true });
  }, [mode, month, focused]);

  const shift = (amount: number) => {
    const next = shiftDateMonth(focused, amount * (mode === 'years' ? 144 : mode === 'months' ? 12 : 1));
    setMonth(monthStart(next)); setFocused(next);
  };
  return createPortal(<div ref={root} popover="manual" className={'morwin-date-picker' + (shortcuts ? ' with-shortcuts' : '')} role="dialog" aria-modal="false" aria-labelledby={heading}>
    {shortcuts && <div className="date-picker-title"><b>Kies een datum</b><button type="button" aria-label="Datumkiezer sluiten" onClick={() => onClose(true)}><X /></button></div>}
    {shortcuts && <div className="date-picker-shortcuts">
      {[[today, 'Vandaag'], [add(today, 1), 'Morgen'], [add(today, 7), 'Volgende week'], [shiftDateMonth(today, 1), 'Volgende maand']].map(([day, label]) => <button key={label} type="button" aria-pressed={value === day} onClick={() => choose(day)}>{label}</button>)}
    </div>}
    <div className="date-picker-heading">
      <div id={heading} aria-live="polite" className="date-picker-period">
        <button type="button" aria-label="Maand kiezen" aria-expanded={mode === 'months'} onClick={() => setMode(mode === 'months' ? 'days' : 'months')}>{format(month, { month: 'long' })}<ChevronDown /></button>
        <button type="button" aria-label="Jaar kiezen" aria-expanded={mode === 'years'} onClick={() => setMode(mode === 'years' ? 'days' : 'years')}>{year}<ChevronDown /></button>
      </div>
      <div className="date-picker-arrows"><button type="button" aria-label={mode === 'years' ? 'Vorige twaalf jaren' : mode === 'months' ? 'Vorig jaar' : 'Vorige maand'} onClick={() => shift(-1)}><ChevronLeft /></button><button type="button" aria-label={mode === 'years' ? 'Volgende twaalf jaren' : mode === 'months' ? 'Volgend jaar' : 'Volgende maand'} onClick={() => shift(1)}><ChevronRight /></button></div>
    </div>
    {mode === 'days' ? <div role="grid" aria-label={format(month, { month: 'long', year: 'numeric' })} className="date-picker-grid">
      <div role="row" className="date-picker-weekdays">{labels.map(label => <span key={label} role="columnheader">{label}</span>)}</div>
      {Array.from({ length: cells.length / 7 }, (_, row) => <div role="row" className="date-picker-week" key={row}>
        {cells.slice(row * 7, row * 7 + 7).map(day => <button type="button" role="gridcell" key={day} data-day={day}
          tabIndex={day === focused ? 0 : -1} aria-selected={value === day} aria-current={day === today ? 'date' : undefined}
          aria-label={format(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (marked.has(day) ? ', met afspraken' : '')}
          data-outside={monthStart(day) !== month} onClick={() => choose(day)} onFocus={() => setFocused(day)}
          onKeyDown={event => {
            const next = moveDate(day, event.key, event.shiftKey);
            if (next) { event.preventDefault(); setFocused(next); setMonth(monthStart(next)); }
          }}>{Number(day.slice(-2))}{marked.has(day) && <i aria-hidden="true" />}</button>)}
      </div>)}
    </div> : <div className="date-picker-options" aria-label={mode === 'months' ? 'Kies een maand' : 'Kies een jaar'}>
      {mode === 'months' ? Array.from({ length: 12 }, (_, i) => {
        const candidate = year + '-' + String(i + 1).padStart(2, '0') + '-01';
        return <button key={i} type="button" aria-pressed={month === candidate} onClick={() => { setMonth(candidate); setFocused(candidate); setMode('days'); }}>{format(candidate, { month: 'short' })}</button>;
      }) : Array.from({ length: 12 }, (_, i) => yearsStart + i).map(candidate => <button type="button" key={candidate} aria-pressed={year === candidate} onClick={() => { const next = candidate + month.slice(4); setMonth(next); setFocused(next); setMode('months'); }}>{candidate}</button>)}
    </div>}
    <div className="date-picker-footer">{allowClear ? <button type="button" className="date-picker-clear" onClick={() => choose('')}>Wissen</button> : <button type="button" className="date-picker-clear" onClick={() => onClose(true)}>Sluiten</button>}<button type="button" onClick={() => choose(today)}>Vandaag</button></div>
  </div>, anchor.current?.closest('dialog') || document.body);
}
