'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { GraduationCap, X } from 'lucide-react';
import { format, type Event } from '../lib/calendar';
import { schoolStatus } from '../lib/school-status';

const schoolTarget = (node: EventTarget | null) =>
  node instanceof Element ? node.closest<HTMLElement>('[data-lesson-day]') : null;

// Use a single recognizer for day, week, month and upcoming cards. A short click
// stays with the existing roster button. An iOS swipe cancels the hold.
export function DayStatus({ events, now, swipe }: {
  events: Event[]; now: Date | null; swipe: RefObject<{x:number;y:number}|null>;
}) {
  const [day, select] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let press: { id:number; x:number; y:number; timer:number } | undefined;
    let suppressClick = false;
    function clear() {
      if (press) window.clearTimeout(press.timer);
      press = undefined;
    }
    function down(e: PointerEvent) {
      clear();
      suppressClick = false;
      const target = schoolTarget(e.target);
      const date = target?.dataset.lessonDay;
      if (!date || !target || !e.isPrimary || e.button !== 0 || dialog.current?.open) return;
      const timer = window.setTimeout(() => {
        if (!target.isConnected || document.hidden || target.dataset.lessonDay !== date) return;
        swipe.current = null;
        suppressClick = true;
        select(date);
      }, 1000);
      press = { id:e.pointerId,x:e.clientX,y:e.clientY,timer };
    }
    function move(e:PointerEvent) {
      if (press && e.pointerId===press.id && Math.hypot(e.clientX-press.x,e.clientY-press.y)>10) clear();
    }
    function menu(e:MouseEvent) {
      if (schoolTarget(e.target)) e.preventDefault();
    }
    function click(e:MouseEvent) {
      // The release that follows the hold may synthesize a click on either surface.
      if (suppressClick && e.detail !== 0) {
        suppressClick = false;
        e.preventDefault();
        e.stopPropagation();
      }
    }
    function keys(e:KeyboardEvent) {
      if(e.key==='Escape') clear();
      const date=schoolTarget(e.target)?.dataset.lessonDay;
      if(date && e.key==='Enter' && e.shiftKey){
        e.preventDefault();
        clear();
        select(date);
      }
    }
    document.addEventListener('pointerdown',down,true);
    document.addEventListener('pointermove',move,true);
    document.addEventListener('pointerup',clear,true);
    document.addEventListener('pointercancel',clear,true);
    document.addEventListener('scroll',clear,true);
    document.addEventListener('contextmenu',menu,true);
    document.addEventListener('click',click,true);
    document.addEventListener('keydown',keys,true);
    window.addEventListener('blur',clear);
    return ()=>{
      clear();
      document.removeEventListener('pointerdown',down,true);
      document.removeEventListener('pointermove',move,true);
      document.removeEventListener('pointerup',clear,true);
      document.removeEventListener('pointercancel',clear,true);
      document.removeEventListener('scroll',clear,true);
      document.removeEventListener('contextmenu',menu,true);
      document.removeEventListener('click',click,true);
      document.removeEventListener('keydown',keys,true);
      window.removeEventListener('blur',clear);
    };
  },[swipe]);

  useEffect(()=>{
    const node=dialog.current;
    if(!node || !day)return;
    node.showModal();
    return ()=>node.close();
  },[day]);

  if(!day || !now)return null;
  const {label,item,next}=schoolStatus(events,day,now);
  const title=(lesson:Event)=>lesson.title.replace(/^\d+\s+/, '');
  const time=(lesson:Event)=>lesson.start+' – '+lesson.end+(lesson.location?' · '+lesson.location:'');
  return <dialog ref={dialog} className="lesson-peek" aria-label="Je schooldag"
    onCancel={()=>select('')} onClick={()=>select('')}>
    <div className="lesson-top"><GraduationCap size={21}/>{format(day,{weekday:'long',day:'numeric',month:'long'})}
      <button aria-label="Sluiten"><X size={20}/></button>
    </div>
    <div aria-live="polite">
      {item ? <><small>{label}</small><h2>{title(item)}</h2><p>{time(item)}</p></> : <h2>{label}</h2>}
      {next&&<div className="lesson-next"><small>Hierna</small><strong>{title(next)}</strong><p>{time(next)}</p></div>}
    </div>
    <span>Tik ergens om te sluiten</span>
  </dialog>;
}
