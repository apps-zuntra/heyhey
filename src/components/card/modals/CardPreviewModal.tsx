import { useEffect, useRef } from 'react';
import { ExternalLink, Pencil, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { CompanySettings, Employee } from '../../../types';
import { PublicCard } from '../PublicCard';
import { publicCardUrl } from '../../../utils/presentation';

interface Props {
  employee: Employee;
  company: CompanySettings | null;
  onClose: () => void;
  onEdit?: (employee: Employee) => void;
}

/** Shows a card exactly as visitors see it, inside a phone frame, without leaving the list. Works for unpublished cards too. */
export function CardPreviewModal({ employee, company, onClose, onEdit }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Preview of ${employee.full_name}'s card`} className="flex max-h-full flex-col items-center gap-3" onClick={event => event.stopPropagation()}>
        <div className="flex w-full items-center justify-between gap-3 text-white">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{employee.full_name}</p>
            <p className="text-xs text-white/70">{employee.is_active ? 'Published' : 'Not published yet: only you can see this'}</p>
          </div>
          <div className="flex items-center gap-2">
            {onEdit && <button type="button" onClick={() => onEdit(employee)} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"><Pencil size={13} aria-hidden="true" />Edit</button>}
            {employee.is_active && <a href={publicCardUrl(employee.slug)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"><ExternalLink size={13} aria-hidden="true" />Open</a>}
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close preview" className="grid h-8 w-8 place-items-center rounded-full bg-white/15 hover:bg-white/25"><X size={16} /></button>
          </div>
        </div>
        <div className="overflow-hidden rounded-[36px] border-[8px] border-[#1c1e22] bg-white shadow-2xl" style={{ width: 'min(390px, calc(100vw - 32px))', height: 'min(760px, calc(100vh - 120px))', '--connection-preview-height': '100%' } as CSSProperties}>
          <PublicCard slug={employee.slug} isPreview previewEmployee={employee} previewCompany={company ?? undefined} />
        </div>
      </div>
    </div>
  );
}
