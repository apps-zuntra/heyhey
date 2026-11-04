import { useDialogFocus } from '../../../hooks/useDialogFocus';
import React, { useState, useEffect } from 'react';
import { bannerSvg, BannerQrSize, BannerSide, MAX_BANNER_LINES } from '../../../utils/banner';
import { publicCardUrl, resolveCardCompanyName } from '../../../utils/presentation';
import { generateQrDataUrl } from '../../../utils/qr';
import { SCENES, brandPalette, safeZones, sceneSvg, type Palette } from '../../../utils/banner-scenes';
import {
  X,
  Video,
  Download,
  ImagePlus,
  Trash2
} from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import Button from '../../common/Button';
import Input from '../../common/Input';

interface BannerEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  company: CompanySettings;
}

type BannerFormat = 'meeting_16_9' | 'linkedin_banner' | 'twitter_header';
type BannerPreset = 'slate' | 'studio' | 'amber' | 'clean' | 'indigo' | 'brand';

export const BannerEditorModal: React.FC<BannerEditorModalProps> = ({
  isOpen,
  onClose,
  employees,
  company,
}) => {
  const [editorView, setEditorView] = useState<'edit' | 'preview'>('edit');
  const dialogRef = useDialogFocus(isOpen, onClose);
  useEffect(() => { dialogRef.current?.querySelector('.studio-body')?.scrollTo({top:0}); }, [editorView]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [format, setFormat] = useState<BannerFormat>('meeting_16_9');
  const [preset, setPreset] = useState<BannerPreset>('slate');
  const [scene, setScene] = useState('circles');
  const [showGuides, setShowGuides] = useState(false);

  // Custom Content
  const [showQrCode, setShowQrCode] = useState(true);
  const [showLogo, setShowLogo] = useState(true);
  const [heading, setHeading] = useState('');
  const [lines, setLines] = useState<string[]>(['', '', '', '']);
  const [scanLabel, setScanLabel] = useState('Scan to save my card');
  const [qrSize, setQrSize] = useState<BannerQrSize>('medium');
  const [side, setSide] = useState<BannerSide>('right');
  const [photo, setPhoto] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [logoData, setLogoData] = useState('');

  const [downloading, setDownloading] = useState(false);



  const selectedEmp = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const cardUrl = selectedEmp ? publicCardUrl(selectedEmp.slug) : window.location.origin;

  // Details are pre-filled from the card, so only what you want to change needs editing.
  useEffect(() => {
    if (!selectedEmp) return;
    setHeading(selectedEmp.full_name || '');
    setLines([selectedEmp.job_title || '', resolveCardCompanyName(selectedEmp, company) || '', cardUrl.replace(/^https?:\/\//, ''), '']);
  }, [selectedEmp?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // The logo has to be inlined so it survives rasterising the SVG; if the host blocks it, the QR simply has no logo.
  useEffect(() => {
    let active = true;
    setLogoData('');
    const url = company.logo_url;
    if (!showLogo || !url) return;
    fetch(url).then(r => r.blob()).then(blob => new Promise<string>((resolve, reject) => { const fr = new FileReader(); fr.onload = () => resolve(String(fr.result)); fr.onerror = reject; fr.readAsDataURL(blob); }))
      .then(value => { if (active && /^data:image\/(png|jpe?g|webp);base64,/i.test(value)) setLogoData(value); })
      .catch(() => { /* no logo in the QR */ });
    return () => { active = false; };
  }, [company.logo_url, showLogo]);
  const handlePhoto = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) { setExportError('Use a PNG, JPG or WebP image.'); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // Scale down to HD and re-encode so the exported file and the preview stay light.
      const scale = Math.min(1, 1920 / img.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale); canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      setPhoto(canvas.toDataURL('image/jpeg', .86)); setPhotoName(file.name); setExportError('');
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { setExportError('That image could not be read.'); URL.revokeObjectURL(url); };
    img.src = url;
  };

  const formats: { id: BannerFormat; label: string; ratio: string; dims: string; desc: string }[] = [
    {
      id: 'meeting_16_9',
      label: 'Virtual Meeting Background',
      ratio: 'aspect-[16/9]',
      dims: '1920 × 1080',
      desc: 'Zoom, Microsoft Teams & Google Meet HD video background',
    },
    {
      id: 'linkedin_banner',
      label: 'LinkedIn Header Banner',
      ratio: 'aspect-[4/1]',
      dims: '1584 × 396',
      desc: 'Personal LinkedIn profile header',
    },
    {
      id: 'twitter_header',
      label: 'Twitter / X Banner',
      ratio: 'aspect-[3/1]',
      dims: '1500 × 500',
      desc: 'High-visibility header for X & social networks',
    },
  ];

  const presets: { id: BannerPreset; label: string; bgClass: string; textColor: string }[] = [
    {
      id: 'slate',
      label: 'Executive Slate',
      bgClass: 'linear-gradient(135deg, #152d27, #24483b)',
      textColor: '#FFFFFF',
    },
    {
      id: 'studio',
      label: 'Modern Studio',
      bgClass: 'linear-gradient(135deg, #14283f, #26445c)',
      textColor: '#FFFFFF',
    },
    {
      id: 'amber',
      label: 'Warm Amber',
      bgClass: 'linear-gradient(135deg, #432c25, #765244)',
      textColor: '#FFFFFF',
    },
    {
      id: 'clean',
      label: 'Crisp Minimalist',
      bgClass: 'linear-gradient(135deg, #f2f0e9, #e6e5db)',
      textColor: '#0A0A0A',
    },
    {
      id: 'indigo',
      label: 'Indigo Nebula',
      bgClass: 'linear-gradient(135deg, #26243f, #464065)',
      textColor: '#FFFFFF',
    },
  ];

  const brandColor = /^#[0-9a-f]{6}$/i.test(company.primary_color || '') ? company.primary_color : '';
  if (brandColor) {
    const [b1, b2] = brandPalette(brandColor);
    presets.push({ id: 'brand', label: 'My brand colour', bgClass: `linear-gradient(135deg, ${b1}, ${b2})`, textColor: '#FFFFFF' });
  }
  const scenePalettes: Record<string, Palette> = {
    slate: ['#152d27', '#24483b', '#d8f3a8'], studio: ['#14283f', '#26445c', '#b8d9f4'], amber: ['#432c25', '#765244', '#f9d9ae'],
    clean: ['#f2f0e9', '#e6e5db', '#273e32'], indigo: ['#26243f', '#464065', '#dfd1ff'],
  };
  const thumbPalette: Palette = preset === 'brand' && brandColor ? brandPalette(brandColor) : scenePalettes[preset] || scenePalettes.slate;
  const sceneThumb = (id: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90" viewBox="0 0 160 90">${sceneSvg(id, 160, 90, thumbPalette, side)}</svg>`)}`;

  const [qr, setQr] = useState('');
  const [exportError, setExportError] = useState('');
  useEffect(() => { let active = true; setQr(''); generateQrDataUrl(cardUrl, {width: 640, margin: 4, color: {dark: '#14251c', light: '#ffffff'}}).then(value => {if(active) setQr(value);}).catch(() => {if(active) setExportError('QR generation failed. Please reopen the studio.');}); return () => {active = false;}; }, [cardUrl]);
  const [width, height] = format === 'linkedin_banner' ? [1584,396] : format === 'twitter_header' ? [1500,500] : [1920,1080];
  const svg = bannerSvg({ width, height, preset: preset === 'brand' && !brandColor ? 'slate' : preset, scene, brandColor, heading, lines, scanLabel, qr, showQrCode, qrSize, side, logo: showLogo ? logoData : '', photo });
  const previewUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const handleDownloadBanner = async () => {
    setDownloading(true); setExportError('');
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to render banner'));
        img.src = previewUrl;
        if (img.complete && img.naturalWidth) resolve();
      });
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Your browser could not create the image.');
      ctx.drawImage(img, 0, 0);
      const link = document.createElement('a'); link.download = `${selectedEmp?.slug || 'banner'}-${format}.png`; link.href = canvas.toDataURL('image/png'); link.click();
    } catch { setExportError('The image could not be exported. Please try again.'); }
    finally {setDownloading(false);}
  };
  if (!isOpen) return null;

  const selectedFormatObj = formats.find((f) => f.id === format) || formats[0];

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Brand background studio" tabIndex={-1} data-view={editorView} className="creation-studio fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="studio-panel bg-white border border-hairline rounded-2xl w-full max-w-6xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="studio-header flex items-center justify-between gap-4 px-6 py-4 border-b border-hairline bg-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Video size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-xl text-ink font-normal">
                  Brand background studio
                </h2>
                <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                  BANNERS
                </span>
              </div>
              <p className="text-xs text-slate mt-0.5">
                Make every meeting and profile feel unmistakably yours.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={onClose}
            aria-label="Close editor"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate hover:text-ink hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </Button>
        </div>

        {/* Modal Body: Split Controls + Live Banner Preview */}
        <div className="studio-mobile-tabs" aria-label="Editor view"><button type="button" aria-pressed={editorView==='edit'} onClick={()=>setEditorView('edit')}>Edit</button><button type="button" aria-pressed={editorView==='preview'} onClick={()=>setEditorView('preview')}>Preview</button></div>
        <div className="studio-body flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Banner Controls (5 cols) */}
          <div className="studio-controls lg:col-span-5 p-6 sm:p-8 space-y-6">
            {/* 1. Target Cardholder */}
            <div>
              <label className="form-label mb-1.5">1. Target Card / Profile</label>
              {employees.length > 0 ? (
                <Input
                  as="select"
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  aria-label="Select card" className="font-medium text-xs sm:text-sm"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} ({emp.job_title})
                    </option>
                  ))}
                </Input>
              ) : (
                <div className="text-xs text-slate">No cards available</div>
              )}
            </div>

            {/* 2. Banner Format */}
            <div className="space-y-2">
              <label className="form-label">2. Banner Dimensions & Format</label>
              <div className="space-y-2">
                {formats.map((fmt) => (
                  <Button
                    variant="ghost"
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormat(fmt.id)}
                    className={`w-full p-3 rounded-xl border text-left transition-all ${
                      format === fmt.id
                        ? 'bg-ink text-white border-ink shadow-sm'
                        : 'bg-surface text-ink border-hairline hover:border-slate'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-xs font-semibold">{fmt.label}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${format === fmt.id ? 'bg-white/20 text-white' : 'bg-white border text-slate'}`}>
                        {fmt.dims}
                      </span>
                    </div>
                    <p className={`text-[10px] mt-1 ${format === fmt.id ? 'text-white/70' : 'text-slate'}`}>
                      {fmt.desc}
                    </p>
                  </Button>
                ))}
              </div>
            </div>

            {/* 3. Style / Preset */}
            <div className="space-y-2">
              <label className="form-label">3. Background Aesthetic</label>
              <div className="grid grid-cols-2 gap-2">
                {presets.map((p) => (
                  <Button
                    variant="ghost"
                    key={p.id}
                    type="button"
                    onClick={() => setPreset(p.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      preset === p.id ? 'border-ink ring-2 ring-ink/20 shadow-xs' : 'border-hairline hover:border-slate'
                    }`}
                  >
                    <div
                      className="w-full h-8 rounded-lg mb-1.5 border border-black/10"
                      style={{ background: p.bgClass }}
                    />
                    <span className="text-xs font-sans font-medium text-ink block">{p.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* 3b. Scene */}
            <div className="space-y-2">
              <label className="form-label" id="scene-label">Scene</label>
              <div className="grid grid-cols-5 gap-1.5" role="group" aria-labelledby="scene-label">
                {SCENES.map((item) => (
                  <button key={item.id} type="button" aria-pressed={scene === item.id} title={item.hint} onClick={() => setScene(item.id)}
                    className={`rounded-lg border overflow-hidden text-left ${scene === item.id ? 'border-ink ring-2 ring-ink/20' : 'border-hairline hover:border-slate'}`}>
                    <img src={sceneThumb(item.id)} alt="" className="w-full aspect-video block" />
                    <span className="block px-1 py-0.5 text-[10px] font-medium text-ink truncate">{item.label}</span>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate">{photo ? 'Your own photo is used instead of a scene. Remove it to use a scene.' : 'Scenes keep the middle calm because you sit in front of it.'}</p>
            </div>

            {/* 4. Details */}
            <div className="space-y-2.5 pt-2 border-t border-hairline">
              <label className="form-label">4. Details panel</label>
              <Input aria-label="Heading" value={heading} maxLength={60} onChange={(ev) => setHeading(ev.target.value)} placeholder="Heading" className="text-sm font-medium" />
              {Array.from({ length: MAX_BANNER_LINES }, (_, i) => (
                <Input key={i} aria-label={`Line ${i + 1}`} value={lines[i] || ''} maxLength={60} onChange={(ev) => setLines(prev => prev.map((line, j) => (j === i ? ev.target.value : line)))} placeholder={['Job title', 'Company', 'Website or link', 'Anything else'][i]} className="text-sm" />
              ))}
              <p className="text-[11px] text-slate">Up to four lines under the heading. Wide banners show the first two.</p>
            </div>

            {/* 5. QR code */}
            <div className="space-y-2.5 pt-2 border-t border-hairline">
              <label className="form-label">5. QR code</label>
              <label className="flex items-center gap-2 p-2 rounded-lg border border-hairline text-xs cursor-pointer hover:bg-surface">
                <input type="checkbox" checked={showQrCode} onChange={(ev) => setShowQrCode(ev.target.checked)} className="rounded text-brand-blue" />
                <span>Show scannable QR code</span>
              </label>
              {showQrCode && (
                <>
                  <Input aria-label="QR caption" value={scanLabel} maxLength={30} onChange={(ev) => setScanLabel(ev.target.value)} placeholder="Caption under the QR" className="text-sm" />
                  <div className="grid grid-cols-3 gap-2" role="group" aria-label="QR size">
                    {(['small', 'medium', 'large'] as BannerQrSize[]).map((size) => (
                      <button key={size} type="button" aria-pressed={qrSize === size} onClick={() => setQrSize(size)} className={`py-2 rounded-lg border text-xs font-medium capitalize ${qrSize === size ? 'bg-ink text-white border-ink' : 'bg-surface border-hairline text-ink'}`}>{size}</button>
                    ))}
                  </div>
                  {format === 'meeting_16_9' && (
                    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Panel side">
                      {(['left', 'right'] as BannerSide[]).map((value) => (
                        <button key={value} type="button" aria-pressed={side === value} onClick={() => setSide(value)} className={`py-2 rounded-lg border text-xs font-medium capitalize ${side === value ? 'bg-ink text-white border-ink' : 'bg-surface border-hairline text-ink'}`}>{value} side</button>
                      ))}
                    </div>
                  )}
                  {company.logo_url && (
                    <label className="flex items-center gap-2 p-2 rounded-lg border border-hairline text-xs cursor-pointer hover:bg-surface">
                      <input type="checkbox" checked={showLogo} onChange={(ev) => setShowLogo(ev.target.checked)} className="rounded text-brand-blue" />
                      <span>Put my logo in the QR code</span>
                    </label>
                  )}
                </>
              )}
            </div>

            {/* 6. Your own photo */}
            <div className="space-y-2.5 pt-2 border-t border-hairline">
              <label className="form-label">6. Your own background photo</label>
              {photo ? (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-hairline text-xs">
                  <span className="truncate">{photoName || 'Your photo'}</span>
                  <button type="button" onClick={() => { setPhoto(''); setPhotoName(''); }} className="inline-flex items-center gap-1 text-slate hover:text-ink"><Trash2 size={13} /> Remove</button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 p-3 rounded-lg border border-dashed border-hairline text-xs cursor-pointer hover:bg-surface">
                  <ImagePlus size={15} />
                  <span>Upload an office, brand or room photo</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Upload background photo" onChange={(ev) => { handlePhoto(ev.target.files?.[0]); ev.target.value = ''; }} />
                </label>
              )}
              <p className="text-[11px] text-slate">Keep the middle of the picture calm. You will be sitting in front of it.</p>
            </div>

            {/* Export Button */}
            <div className="pt-2">
              <Button
                variant="primary"
                type="button"
                onClick={handleDownloadBanner}
                disabled={downloading || !selectedEmp || (showQrCode && !qr)}
                className="w-full flex items-center justify-center gap-2 py-3"
              >
                <Download size={16} />
                <span>{downloading ? 'Rendering HD PNG...' : `Download ${selectedFormatObj.dims} PNG`}</span>
              </Button>
            </div>
          </div>

          {/* Right Column: Live High-Resolution Visual Preview (7 cols) */}
          <div className="studio-preview lg:col-span-7 bg-surface p-6 sm:p-8 flex flex-col justify-center items-center overflow-y-auto">
            <div className="w-full max-w-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate">
                  Your finished design
                </span>
                <span className="text-[10px] font-mono text-slate bg-white px-2 py-0.5 rounded border border-hairline">
                  {selectedFormatObj.dims}
                </span>
              </div>

              <div className="relative">
                <img src={previewUrl} alt={`Banner for ${selectedEmp?.full_name || 'your profile'}`} className="w-full rounded-xl shadow-xl border border-black/10" />
                {showGuides && safeZones(format === 'meeting_16_9' ? 'meeting' : format === 'linkedin_banner' ? 'linkedin' : 'twitter', side).map((zone) => (
                  <div key={zone.label} aria-hidden className="absolute border-2 border-dashed border-amber-300 bg-amber-300/10 rounded-lg pointer-events-none flex items-start justify-center"
                    style={{ left: `${zone.x * 100}%`, top: `${zone.y * 100}%`, width: `${zone.w * 100}%`, height: `${zone.h * 100}%` }}>
                    <span className="mt-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">{zone.label}</span>
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate cursor-pointer">
                <input type="checkbox" checked={showGuides} onChange={(ev) => setShowGuides(ev.target.checked)} className="rounded text-brand-blue" />
                <span>Show where you will sit (guide only, not in the downloaded image)</span>
              </label>
              {exportError && <p role="alert" className="text-sm text-red-700">{exportError}</p>}

              <div className="text-center text-xs text-slate">
                Clicking <strong>&ldquo;Download PNG&rdquo;</strong> will render this exact layout to a crisp, lossless image file ready to import directly into your video conferencing or social settings.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BannerEditorModal;
