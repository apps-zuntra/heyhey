import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download } from 'lucide-react';
import { CRM_FORMATS, type CrmFormat } from '../../utils/crm-export';

interface Props {
  label: string;
  disabled?: boolean;
  onExport: (format: CrmFormat) => void;
  align?: 'left' | 'right';
}

/** One button, then a short list of where the contacts are going: each choice downloads the file that tool expects. */
export function ExportMenu({ label, disabled, onExport, align = 'right' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-hairline hover:border-ink text-xs font-medium text-ink transition-colors cursor-pointer disabled:opacity-50"
      >
        <Download size={14} />
        <span>{label}</span>
        <ChevronDown size={13} />
      </button>
      {open && (
        <ul role="menu" aria-label="Export format" className={`absolute z-20 mt-1.5 w-72 rounded-xl border border-hairline bg-white shadow-lg py-1.5 ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {CRM_FORMATS.map((format) => (
            <li key={format.id} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setOpen(false); onExport(format.id); }}
                className="w-full text-left px-3.5 py-2 hover:bg-surface cursor-pointer"
              >
                <span className="block text-xs font-medium text-ink">{format.label}</span>
                <span className="block text-[11px] text-slate">{format.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
