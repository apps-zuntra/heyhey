import React, { useState } from 'react';
import {
  X,
  Video,
  Download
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
type BannerPreset = 'slate' | 'studio' | 'amber' | 'clean' | 'indigo';

export const BannerEditorModal: React.FC<BannerEditorModalProps> = ({
  isOpen,
  onClose,
  employees,
  company,
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [format, setFormat] = useState<BannerFormat>('meeting_16_9');
  const [preset, setPreset] = useState<BannerPreset>('slate');

  // Custom Content
  const [showQrCode, setShowQrCode] = useState(true);
  const [showLogo, setShowLogo] = useState(true);
  const [showRole, setShowRole] = useState(true);
  const [showUrl, setShowUrl] = useState(true);

  const [downloading, setDownloading] = useState(false);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const cardUrl = selectedEmp ? `${window.location.origin}/card/${selectedEmp.slug}` : window.location.origin;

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
      desc: 'Standard personal or company LinkedIn profile header',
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
      bgClass: 'linear-gradient(135deg, #11100F 0%, #1F1C18 50%, #151412 100%)',
      textColor: '#FFFFFF',
    },
    {
      id: 'studio',
      label: 'Modern Studio',
      bgClass: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
      textColor: '#FFFFFF',
    },
    {
      id: 'amber',
      label: 'Warm Amber',
      bgClass: 'linear-gradient(135deg, #2D1810 0%, #1A0D08 100%)',
      textColor: '#FFFFFF',
    },
    {
      id: 'clean',
      label: 'Crisp Minimalist',
      bgClass: 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)',
      textColor: '#0A0A0A',
    },
    {
      id: 'indigo',
      label: 'Indigo Nebula',
      bgClass: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
      textColor: '#FFFFFF',
    },
  ];

  const activePreset = presets.find((p) => p.id === preset) || presets[0];

  // Client-side high-res canvas rendering & PNG download
  const handleDownloadBanner = () => {
    setDownloading(true);
    try {
      let width = 1920;
      let height = 1080;
      if (format === 'linkedin_banner') {
        width = 1584;
        height = 396;
      } else if (format === 'twitter_header') {
        width = 1500;
        height = 500;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw Gradient
      const grad = ctx.createLinearGradient(0, 0, width, height);
      if (preset === 'slate') {
        grad.addColorStop(0, '#11100F');
        grad.addColorStop(0.5, '#1F1C18');
        grad.addColorStop(1, '#151412');
      } else if (preset === 'studio') {
        grad.addColorStop(0, '#1E293B');
        grad.addColorStop(1, '#0F172A');
      } else if (preset === 'amber') {
        grad.addColorStop(0, '#2D1810');
        grad.addColorStop(1, '#1A0D08');
      } else if (preset === 'indigo') {
        grad.addColorStop(0, '#1E1B4B');
        grad.addColorStop(1, '#312E81');
      } else {
        grad.addColorStop(0, '#F8FAFC');
        grad.addColorStop(1, '#E2E8F0');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Decorative Grid / Glow
      ctx.strokeStyle = preset === 'clean' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      const isLight = preset === 'clean';
      const primaryColor = isLight ? '#0A0A0A' : '#FFFFFF';
      const secondaryColor = isLight ? '#475569' : 'rgba(255,255,255,0.7)';
      const accentColor = '#2563EB';

      // Company Branding (Top Left)
      if (showLogo) {
        ctx.fillStyle = secondaryColor;
        ctx.font = '600 24px monospace';
        ctx.fillText((company.company_name || 'ZUNTRA DIGITAL').toUpperCase(), 80, 80);
      }

      // Format indicator (Top Right)
      ctx.fillStyle = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(width - 240, 50, 160, 40);
      ctx.fillStyle = secondaryColor;
      ctx.font = '500 18px monospace';
      ctx.fillText(`${width} × ${height} HD`, width - 225, 76);

      // Name & Title (Bottom Left or Center)
      const empName = selectedEmp?.full_name || 'Executive Cardholder';
      const empRole = selectedEmp?.job_title || 'Leadership & Management';

      ctx.fillStyle = primaryColor;
      ctx.font = format === 'linkedin_banner' ? '700 48px sans-serif' : '700 68px sans-serif';
      const yOffset = format === 'linkedin_banner' ? height - 120 : height - 190;
      ctx.fillText(empName, 80, yOffset);

      if (showRole) {
        ctx.fillStyle = secondaryColor;
        ctx.font = '400 30px sans-serif';
        ctx.fillText(empRole, 80, yOffset + 50);
      }

      if (showUrl) {
        ctx.fillStyle = accentColor;
        ctx.font = '500 24px monospace';
        ctx.fillText(cardUrl, 80, yOffset + 95);
      }

      // Download trigger
      const link = document.createElement('a');
      link.download = `${selectedEmp?.slug || 'banner'}-${format}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (e) {
      console.error('Failed to generate banner image', e);
    } finally {
      setDownloading(false);
    }
  };

  const selectedFormatObj = formats.find((f) => f.id === format) || formats[0];

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-hairline rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Video size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-xl text-ink font-normal">
                  Virtual Meeting & Social Banners Studio
                </h2>
                <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                  BANNERS
                </span>
              </div>
              <p className="text-xs text-slate mt-0.5">
                Generate high-resolution 1920x1080 Zoom/Teams meeting backgrounds and social profile banners.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate hover:text-ink hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </Button>
        </div>

        {/* Modal Body: Split Controls + Live Banner Preview */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Banner Controls (5 cols) */}
          <div className="lg:col-span-5 p-6 sm:p-8 space-y-6">
            {/* 1. Target Cardholder */}
            <div>
              <label className="form-label mb-1.5">1. Target Card / Profile</label>
              {employees.length > 0 ? (
                <Input
                  as="select"
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="font-medium text-xs sm:text-sm"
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

            {/* 4. Overlay Elements */}
            <div className="space-y-2.5 pt-2 border-t border-hairline">
              <label className="form-label">4. Display Elements</label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 p-2 rounded-lg border border-hairline text-xs cursor-pointer hover:bg-surface">
                  <input
                    type="checkbox"
                    checked={showRole}
                    onChange={(e) => setShowRole(e.target.checked)}
                    className="rounded text-brand-blue"
                  />
                  <span>Job Role</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg border border-hairline text-xs cursor-pointer hover:bg-surface">
                  <input
                    type="checkbox"
                    checked={showLogo}
                    onChange={(e) => setShowLogo(e.target.checked)}
                    className="rounded text-brand-blue"
                  />
                  <span>Company Brand</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg border border-hairline text-xs cursor-pointer hover:bg-surface">
                  <input
                    type="checkbox"
                    checked={showUrl}
                    onChange={(e) => setShowUrl(e.target.checked)}
                    className="rounded text-brand-blue"
                  />
                  <span>Card Link</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg border border-hairline text-xs cursor-pointer hover:bg-surface">
                  <input
                    type="checkbox"
                    checked={showQrCode}
                    onChange={(e) => setShowQrCode(e.target.checked)}
                    className="rounded text-brand-blue"
                  />
                  <span>Corner QR Marker</span>
                </label>
              </div>
            </div>

            {/* Export Button */}
            <div className="pt-2">
              <Button
                variant="primary"
                type="button"
                onClick={handleDownloadBanner}
                disabled={downloading}
                className="w-full flex items-center justify-center gap-2 py-3"
              >
                <Download size={16} />
                <span>{downloading ? 'Rendering HD PNG...' : `Download ${selectedFormatObj.dims} PNG`}</span>
              </Button>
            </div>
          </div>

          {/* Right Column: Live High-Resolution Visual Preview (7 cols) */}
          <div className="lg:col-span-7 bg-surface p-6 sm:p-8 flex flex-col justify-center items-center overflow-y-auto">
            <div className="w-full max-w-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate">
                  High-Definition Banner Canvas Preview
                </span>
                <span className="text-[10px] font-mono text-slate bg-white px-2 py-0.5 rounded border border-hairline">
                  {selectedFormatObj.dims}
                </span>
              </div>

              {/* The Banner Canvas Visual Box */}
              <div
                className={`w-full ${selectedFormatObj.ratio} rounded-2xl shadow-xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden border border-black/10 transition-all`}
                style={{
                  background: activePreset.bgClass,
                  color: activePreset.textColor,
                }}
              >
                {/* Background Subtle Grid Texture */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-10"
                  style={{
                    backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                  }}
                />

                {/* Top Row: Brand & Resolution Badge */}
                <div className="flex items-center justify-between relative z-10">
                  {showLogo ? (
                    <span className="font-mono text-xs tracking-widest uppercase font-semibold opacity-85">
                      {company.company_name || 'ZUNTRA DIGITAL'}
                    </span>
                  ) : <div />}

                  <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-black/20 backdrop-blur-xs opacity-80">
                    {selectedFormatObj.dims} HD
                  </span>
                </div>

                {/* Bottom Row: Profile Info & QR */}
                <div className="flex items-end justify-between relative z-10 mt-auto pt-6">
                  <div className="space-y-1 max-w-md">
                    <h3
                      className={`font-sans font-normal leading-tight ${
                        format === 'linkedin_banner' ? 'text-2xl sm:text-3xl' : 'text-2xl sm:text-4xl'
                      }`}
                    >
                      {selectedEmp?.full_name || 'Executive Cardholder'}
                    </h3>
                    {showRole && (
                      <p className="text-xs sm:text-sm opacity-80 font-sans">
                        {selectedEmp?.job_title || 'Leadership & Management'}
                      </p>
                    )}
                    {showUrl && (
                      <p className="text-[11px] sm:text-xs font-mono text-brand-blue pt-1 truncate">
                        {cardUrl}
                      </p>
                    )}
                  </div>

                  {showQrCode && (
                    <div className="p-2 rounded-xl bg-white shadow-md border border-black/5 shrink-0 hidden sm:flex flex-col items-center">
                      <div className="w-14 h-14 bg-surface rounded-lg flex items-center justify-center font-mono text-[9px] text-slate">
                        [QR CODE]
                      </div>
                      <span className="text-[8px] font-mono text-slate mt-1 uppercase">Scan to Card</span>
                    </div>
                  )}
                </div>
              </div>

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
