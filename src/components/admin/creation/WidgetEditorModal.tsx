import { useEffect, useState } from 'react';
import { X, Code2, Copy, Check, Download } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { widgetHtml, WidgetStyle } from '../../../utils/widget';
import { publicCardUrl, downloadText } from '../../../utils/presentation';
import { generateQrDataUrl } from '../../../utils/qr';
import { PublicCard } from '../../card/PublicCard';
import Button from '../../common/Button';
import Input from '../../common/Input';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  company: CompanySettings;
}

export function WidgetEditorModal({ isOpen, onClose, employees, company }: Props) {
  const [editorView, setEditorView] = useState<'edit' | 'preview'>('edit');
  const dialogRef = useDialogFocus(isOpen, onClose);

  useEffect(() => {
    dialogRef.current?.querySelector('.studio-body')?.scrollTo({ top: 0 });
  }, [editorView]);

  const [selectedId, setSelectedId] = useState('');
  const [style, setStyle] = useState<WidgetStyle>('floating_badge');
  const [theme, setTheme] = useState('light');
  const [position, setPosition] = useState('bottom-right');
  const [format, setFormat] = useState('html');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [qr, setQr] = useState('');

  const employee = employees.find((e) => e.id === selectedId) || employees[0];
  const url = employee ? publicCardUrl(employee.slug) : '';

  useEffect(() => {
    let active = true;
    setQr('');
    if (url) {
      generateQrDataUrl(url, { width: 200, margin: 4 })
        .then((value) => {
          if (active) setQr(value);
        })
        .catch(() => {
          if (active) setError('QR generation failed. Reopen the editor to retry.');
        });
    }
    return () => {
      active = false;
    };
  }, [url]);

  const options = { url, style, theme, position, brand: company.primary_color, qr };
  const html = employee ? widgetHtml(employee, options) : '';
  const snippet =
    format === 'html'
      ? html
      : `export function ContactWidget() {\n  return <div dangerouslySetInnerHTML={{ __html: ${JSON.stringify(html)} }} />;\n}`;

  if (!isOpen) return null;

  const layouts: [WidgetStyle, string, string][] = [
    ['floating_badge', 'Floating badge', 'A contact link in the corner of your site.'],
    ['inline_card', 'Inline card', 'A compact identity for a bio or footer.'],
    ['qr_chip', 'QR contact', 'A real QR code beside your contact link.'],
    ['full_frame', 'Full profile', 'Embed the complete published card.'],
  ];

  const handleCopyCode = async () => {
    setError('');
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy is unavailable. Download the HTML or select the code above.');
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Website widget editor"
      tabIndex={-1}
      data-view={editorView}
      className="creation-studio fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
    >
      <div className="studio-panel bg-white border border-hairline rounded-2xl w-full max-w-6xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <header className="studio-header flex items-center justify-between gap-4 px-6 py-4 border-b border-hairline shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-blue/10 text-brand-blue flex items-center justify-center">
              <Code2 size={20} className="shrink-0" />
            </div>
            <div>
              <h2 className="text-xl font-normal text-ink">Website widget</h2>
              <p className="text-xs text-slate mt-0.5">A small introduction, anywhere on your site.</p>
            </div>
          </div>
          <Button variant="icon" aria-label="Close editor" onClick={onClose}>
            <X size={20} />
          </Button>
        </header>

        {/* Mobile Tabs */}
        <div className="studio-mobile-tabs shrink-0" aria-label="Editor view">
          <button type="button" aria-pressed={editorView === 'edit'} onClick={() => setEditorView('edit')}>
            Edit
          </button>
          <button type="button" aria-pressed={editorView === 'preview'} onClick={() => setEditorView('preview')}>
            Preview
          </button>
        </div>

        {/* Body */}
        <div className="studio-body flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Controls Column */}
          <div className="studio-controls p-5 sm:p-7 space-y-6 min-w-0 overflow-y-auto">
            {!employee ? (
              <p className="rounded-xl bg-yellow-light p-4 text-sm text-ink-deep">
                Create a card first to generate a working contact widget.
              </p>
            ) : (
              <Input
                as="select"
                label="Card to embed"
                value={employee.id}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.full_name}
                  </option>
                ))}
              </Input>
            )}

            <fieldset>
              <legend className="form-label">Layout</legend>
              <div className="grid sm:grid-cols-2 gap-2 mt-2">
                {layouts.map(([id, label, description]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={style === id}
                    onClick={() => setStyle(id)}
                    className={`studio-choice rounded-xl border p-4 text-left transition-all ${
                      style === id
                        ? 'bg-ink text-white border-ink shadow-xs'
                        : 'border-hairline bg-white hover:border-slate/40 text-ink'
                    }`}
                  >
                    <strong className="block text-sm">{label}</strong>
                    <span className={`block text-xs mt-1 leading-relaxed ${style === id ? 'opacity-80' : 'text-slate'}`}>
                      {description}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            {style !== 'full_frame' && (
              <fieldset>
                <legend className="form-label">Appearance</legend>
                <div className="flex flex-wrap gap-2 mt-2">
                  {['light', 'dark', 'brand'].map((t) => (
                    <Button
                      key={t}
                      variant="secondary"
                      aria-pressed={theme === t}
                      onClick={() => setTheme(t)}
                      className={theme === t ? 'ring-2 ring-brand-blue capitalize font-semibold' : 'capitalize'}
                    >
                      {t}
                    </Button>
                  ))}
                </div>
              </fieldset>
            )}

            {style === 'floating_badge' && (
              <Input
                as="select"
                label="Position on your website"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
              </Input>
            )}

            <section className="space-y-3 pt-2 border-t border-hairline">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h3 className="text-sm font-semibold text-ink">Embed Code</h3>
                <div className="flex gap-1">
                  {['html', 'react'].map((f) => (
                    <Button
                      variant="secondary"
                      key={f}
                      aria-pressed={format === f}
                      onClick={() => setFormat(f)}
                      className={`text-xs uppercase px-3 py-1.5 ${format === f ? 'ring-2 ring-brand-blue font-bold' : ''}`}
                    >
                      {f}
                    </Button>
                  ))}
                </div>
              </div>

              <pre className="bg-ink text-white p-4 rounded-xl text-xs overflow-auto max-h-40 whitespace-pre-wrap break-all font-mono leading-relaxed">
                <code>{snippet || 'Select a card to generate code.'}</code>
              </pre>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={!employee || (style === 'qr_chip' && !qr)}
                  onClick={() => downloadText(html, 'contact-widget.html', 'text/html')}
                >
                  <Download size={15} />
                  Download HTML
                </Button>
              </div>

              {error && (
                <p role="alert" className="text-sm text-rose-700 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                  {error}
                </p>
              )}
            </section>
          </div>

          {/* Preview Column */}
          <section className="studio-preview min-w-0 bg-surface p-5 sm:p-7 border-t lg:border-t-0 lg:border-l border-hairline overflow-y-auto">
            <p className="text-xs uppercase tracking-widest text-steel mb-4 font-mono font-medium">Website Preview</p>
            <div className="rounded-2xl border border-hairline overflow-hidden bg-white shadow-xs">
              <div className="p-3 border-b border-hairline text-xs font-mono text-slate bg-surface-soft flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate/20 inline-block" />
                your-website.com
              </div>
              <div className="relative min-h-[380px] p-4">
                {style === 'full_frame' && employee ? (
                  <div className="h-[520px] overflow-auto">
                    <PublicCard slug={employee.slug} isPreview previewEmployee={employee} previewCompany={company} />
                  </div>
                ) : (
                  <>
                    <div aria-hidden="true" className="space-y-3 mb-10">
                      <div className="h-6 bg-surface rounded w-1/2" />
                      <div className="h-3 bg-surface rounded" />
                      <div className="h-3 bg-surface rounded w-3/4" />
                    </div>
                    {employee && (
                      <div dangerouslySetInnerHTML={{ __html: widgetHtml(employee, { ...options, preview: true }) }} />
                    )}
                  </>
                )}
              </div>
            </div>
            <p className="text-xs text-slate leading-relaxed mt-4">
              The widget opens your published card. Floating badges stay pinned to the selected screen corner.
            </p>
          </section>
        </div>

        {/* Fixed Footer */}
        <footer className="shrink-0 px-6 py-3.5 border-t border-hairline bg-surface flex items-center justify-between gap-3">
          <p className="text-xs text-slate hidden sm:block">Embed widgets update dynamically to mirror your digital card.</p>
          <div className="flex items-center gap-3 ml-auto">
            <Button variant="ghost" type="button" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              disabled={!employee || (style === 'qr_chip' && !qr)}
              onClick={handleCopyCode}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied to Clipboard' : 'Copy Embed Code'}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default WidgetEditorModal;
