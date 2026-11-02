import { useEffect, useRef } from 'react';
/** Keep keyboard focus inside the active editor and return it to its trigger. */
export function useDialogFocus(isOpen: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (!isOpen || !ref.current) return;
    const previous = document.activeElement as HTMLElement | null;
    const root = ref.current;
    const controls = () => Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')).filter(el => el.getClientRects().length && !el.closest('[inert]'));
    (controls()[0] || root).focus();
    const key = (event: KeyboardEvent) => {
      if(event.key === 'Escape') {event.preventDefault(); close.current();}
      if(event.key === 'Tab') {
        const items = controls(); const first=items[0],last=items[items.length-1];
        if(!first) {event.preventDefault();root.focus();return;}
        if(event.shiftKey && (document.activeElement===first || document.activeElement===root)) {event.preventDefault();last.focus();}
        else if(!event.shiftKey && document.activeElement===last) {event.preventDefault();first.focus();}
      }
    };
    root.addEventListener('keydown',key);
    return () => {root.removeEventListener('keydown',key);previous?.focus();};
  }, [isOpen]);
  return ref;
}
