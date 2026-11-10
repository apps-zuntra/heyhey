import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';

export interface RowAction {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onSelect?: () => void;
  /** Renders a link instead of a button (opens in a new tab). */
  href?: string;
  disabled?: boolean;
  /** Shown under the label, e.g. why an action is unavailable. */
  hint?: string;
  danger?: boolean;
  /** Puts a divider above this item. */
  separated?: boolean;
}

interface Props {
  label: string;
  actions: RowAction[];
}

const MENU_WIDTH = 232;

/**
 * A "..." button with a short list of secondary actions. The list is drawn on the page body, not inside the table, so
 * the table's overflow can never clip it (the last row's menu used to be the risk), and it flips upward near the bottom.
 */
export function RowActionsMenu({ label, actions }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  const place = useCallback(() => {
    const rect = button.current?.getBoundingClientRect();
    if (!rect) return;
    const height = menu.current?.offsetHeight ?? actions.length * 40 + 12;
    const up = rect.bottom + height + 8 > window.innerHeight && rect.top > height + 8;
    const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    setPos({ top: up ? rect.top - height - 6 : rect.bottom + 6, left, up });
  }, [actions.length]);

  useLayoutEffect(() => { if (open) place(); }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menu.current?.contains(target) || button.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); button.current?.focus(); return; }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);
      if (!items.length) return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = event.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
      items[next].focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  // Move focus into the list when it opens, so the keyboard works straight away.
  useEffect(() => {
    if (!open || !pos) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus();
  }, [open, pos]);

  const itemClass = (action: RowAction) =>
    `flex w-full items-start gap-2.5 px-3.5 py-2 text-left text-xs transition-colors ${
      action.disabled
        ? 'cursor-not-allowed text-steel'
        : action.danger
          ? 'cursor-pointer text-rose-700 hover:bg-rose-50'
          : 'cursor-pointer text-ink hover:bg-surface'
    }`;

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title="More actions"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 w-9 min-w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-white text-slate transition-colors hover:border-ink hover:text-ink cursor-pointer"
      >
        <MoreHorizontal size={16} />
      </button>
      {open && createPortal(
        <ul
          ref={menu}
          role="menu"
          aria-label={label}
          style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: MENU_WIDTH, visibility: pos ? 'visible' : 'hidden' }}
          className="z-50 rounded-xl border border-hairline bg-white py-1.5 shadow-lg"
        >
          {actions.map((action) => (
            <li key={action.key} role="none" className={action.separated ? 'mt-1.5 border-t border-hairline pt-1.5' : ''}>
              {action.href && !action.disabled ? (
                <a role="menuitem" href={action.href} target="_blank" rel="noreferrer" className={itemClass(action)} onClick={() => setOpen(false)}>
                  <span className="mt-0.5 shrink-0">{action.icon}</span>
                  <span><span className="block font-medium">{action.label}</span>{action.hint && <span className="block text-[11px] text-slate">{action.hint}</span>}</span>
                </a>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  aria-disabled={action.disabled || undefined}
                  className={itemClass(action)}
                  onClick={() => { if (action.disabled) return; setOpen(false); action.onSelect?.(); }}
                >
                  <span className="mt-0.5 shrink-0">{action.icon}</span>
                  <span><span className="block font-medium">{action.label}</span>{action.hint && <span className="block text-[11px] text-slate">{action.hint}</span>}</span>
                </button>
              )}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  );
}

export default RowActionsMenu;
