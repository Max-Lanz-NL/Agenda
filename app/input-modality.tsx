'use client';
import { useEffect } from 'react';

// Mouse and touch do not need a focus ring; keyboard navigation still does.
export function InputModality() {
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const resize = () => {
      root.style.setProperty('--visual-height', `${viewport?.height ?? window.innerHeight}px`);
      root.style.setProperty('--keyboard-inset', `${Math.max(0, window.innerHeight - (viewport?.height ?? window.innerHeight) - (viewport?.offsetTop ?? 0))}px`);
    };
    resize();
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    const pointer = () => { root.dataset.inputModality = 'pointer'; };
    const keyboard = () => { root.dataset.inputModality = 'keyboard'; };
    document.addEventListener('pointerdown', pointer, true);
    document.addEventListener('keydown', keyboard, true);
    return () => {
      document.removeEventListener('pointerdown', pointer, true);
      document.removeEventListener('keydown', keyboard, true);
      delete root.dataset.inputModality;
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      root.style.removeProperty('--visual-height');
      root.style.removeProperty('--keyboard-inset');
    };
  }, []);
  return null;
}
