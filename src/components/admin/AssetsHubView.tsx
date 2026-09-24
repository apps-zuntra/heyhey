import React, { useState } from 'react';
import {
  Mail,
  Video,
  Ticket,
  Code2,
  Copy,
  Check,
  Download
} from 'lucide-react';
import { Employee, CompanySettings } from '../../types';
import Button from '../common/Button';
import Input from '../common/Input';

interface AssetsHubViewProps {
  employees: Employee[];
  company: CompanySettings;
  onOpenWidgetStudio?: () => void;
  onOpenBannerStudio?: () => void;
  onOpenSignatureStudio?: () => void;
}

export const AssetsHubView: React.FC<AssetsHubViewProps> = ({
  employees,
  company,
  onOpenWidgetStudio,
  onOpenBannerStudio,
  onOpenSignatureStudio,
}) => {
  const [activeTab, setActiveTab] = useState<'signature' | 'background' | 'badge' | 'widget'>('signature');
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [copiedSignature, setCopiedSignature] = useState(false);
  const [copiedWidget, setCopiedWidget] = useState(false);
  const [bgStyle, setBgStyle] = useState<'dark' | 'blur' | 'warm'>('dark');

  const selectedEmp = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const cardUrl = selectedEmp ? `${window.location.origin}/card/${selectedEmp.slug}` : '';

  const handleCopySignatureHtml = async () => {
    if (!selectedEmp) return;
    const html = `
<table cellpadding="0" cellspacing="0" border="0" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; line-height: 1.4; color: #141413;">
  <tr>
    <td style="padding-right: 14px; vertical-align: middle;">
      <img src="${selectedEmp.profile_photo_url || ''}" alt="${selectedEmp.full_name}" width="64" height="64" style="border-radius: 50%; object-fit: cover; display: block;" />
    </td>
    <td style="border-left: 2px solid #CC785C; padding-left: 14px; vertical-align: middle;">
      <div style="font-weight: bold; font-size: 15px; color: #141413;">${selectedEmp.full_name}</div>
      <div style="color: #6C6A64; font-size: 12px; margin-top: 2px;">${selectedEmp.job_title}</div>
      <div style="color: #8E8B82; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px;">${company?.company_name || ''}</div>
      <div style="margin-top: 6px;">
        <a href="${cardUrl}" style="display: inline-block; padding: 4px 10px; background-color: #141413; color: #FAF9F5; text-decoration: none; border-radius: 6px; font-size: 11px; font-weight: 500;">View Digital Card →</a>
      </div>
    </td>
  </tr>
</table>`;

    try {
      await navigator.clipboard.writeText(html);
      setCopiedSignature(true);
      setTimeout(() => setCopiedSignature(false), 2000);
    } catch {
      console.error('Failed to copy');
    }
  };

  const widgetSnippet = selectedEmp
    ? `<div data-zuntra-card="${selectedEmp.slug}" data-theme="ivory"></div>\n<script src="${window.location.origin}/embed.js" async></script>`
    : '';

  const handleCopyWidget = async () => {
    try {
      await navigator.clipboard.writeText(widgetSnippet);
      setCopiedWidget(true);
      setTimeout(() => setCopiedWidget(false), 2000);
    } catch {
      console.error('Failed to copy');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand-blue">
            Brand Collateral & Supporting Assets
          </span>
          <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">
            Signature & Assets Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate mt-1">
            Generate email signatures, Zoom/Teams backgrounds, print-ready conference badges, and web widgets.
          </p>
        </div>

        {/* Card Selector Dropdown & Studio Launcher */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {employees.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-steel hidden sm:inline">Active Card:</span>
              <Input as="select"
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="h-10 px-3 text-xs sm:text-sm bg-white border border-hairline rounded-xl focus:outline-none focus:border-brand-blue text-ink"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.job_title})
                  </option>
                ))}
              </Input>
            </div>
          )}

          {activeTab === 'signature' && onOpenSignatureStudio && (
            <Button
              variant="primary"
              onClick={onOpenSignatureStudio}
              className="text-xs py-2 px-3.5 rounded-xl uppercase font-mono tracking-wide"
            >
              Open Signature Studio &rarr;
            </Button>
          )}

          {activeTab === 'background' && onOpenBannerStudio && (
            <Button
              variant="primary"
              onClick={onOpenBannerStudio}
              className="text-xs py-2 px-3.5 rounded-xl uppercase font-mono tracking-wide"
            >
              Open Banner Studio &rarr;
            </Button>
          )}

          {activeTab === 'widget' && onOpenWidgetStudio && (
            <Button
              variant="primary"
              onClick={onOpenWidgetStudio}
              className="text-xs py-2 px-3.5 rounded-xl uppercase font-mono tracking-wide"
            >
              Open Widget Studio &rarr;
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'signature', label: 'Email Signature Generator', icon: Mail },
          { id: 'background', label: 'Virtual Meeting Backgrounds', icon: Video },
          { id: 'badge', label: 'Event & Conference Badges', icon: Ticket },
          { id: 'widget', label: 'Embeddable Web Widget', icon: Code2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <Button variant="ghost"
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-ink text-white shadow-xs'
                  : 'bg-white text-steel hover:text-black border border-hairline'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </Button>
          );
        })}
      </div>

      {/* TAB 1: Email Signature */}
      {activeTab === 'signature' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-hairline shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-hairline">
                <h3 className="font-sans text-base font-medium text-ink">
                  Live Signature Preview
                </h3>
                <span className="text-[10px] font-mono text-steel uppercase">
                  Formatted for Gmail, Outlook & Apple Mail
                </span>
              </div>

              {/* Signature Render Box */}
              <div className="p-6 bg-surface rounded-xl border border-dashed border-hairline">
                <div className="flex items-center gap-4">
                  <img
                    src={selectedEmp?.profile_photo_url || ''}
                    alt={selectedEmp?.full_name}
                    className="w-16 h-16 rounded-full object-cover shadow-xs border border-white"
                  />
                  <div className="border-l-2 border-brand-blue pl-4 space-y-0.5">
                    <div className="font-bold text-sm text-ink">{selectedEmp?.full_name}</div>
                    <div className="text-xs text-slate">{selectedEmp?.job_title}</div>
                    <div className="text-[10px] font-mono text-steel uppercase tracking-wider">
                      {company?.company_name || ''}
                    </div>
                    <div className="pt-2">
                      <span className="inline-block px-2.5 py-1 rounded bg-ink text-white text-[10px] font-mono">
                        View Digital Card →
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  onClick={handleCopySignatureHtml}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-ink hover:bg-charcoal shadow-sm transition-all cursor-pointer"
                >
                  {copiedSignature ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{copiedSignature ? 'HTML Signature Copied!' : 'Copy HTML Signature'}</span>
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-hairline shadow-2xs space-y-3">
              <h4 className="font-sans text-base font-normal text-ink">
                Setup Instructions
              </h4>
              <div className="space-y-2.5 text-xs text-slate leading-relaxed">
                <p><strong>1. Gmail:</strong> Go to Settings → General → Signature → Paste directly into the signature box.</p>
                <p><strong>2. Outlook Web:</strong> Settings → Mail → Compose & Reply → Email Signature → Paste.</p>
                <p><strong>3. Apple Mail:</strong> Preferences → Signatures → Uncheck &quot;Always match default message font&quot; → Paste.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Virtual Meeting Backgrounds */}
      {activeTab === 'background' && (
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            {(['dark', 'blur', 'warm'] as const).map((s) => (
              <Button variant="ghost"
                key={s}
                type="button"
                onClick={() => setBgStyle(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider border transition-all ${
                  bgStyle === s
                    ? 'bg-ink text-white border-ink'
                    : 'bg-white text-steel border-hairline'
                }`}
              >
                {s === 'dark' ? 'Executive Slate' : s === 'blur' ? 'Modern Studio' : 'Warm Ambient'}
              </Button>
            ))}
          </div>

          {/* Virtual Background Canvas Preview (16:9 1920x1080) */}
          <div
            className="w-full aspect-[16/9] max-w-3xl rounded-3xl p-8 sm:p-10 shadow-xl relative overflow-hidden flex flex-col justify-between text-white border border-white/10"
            style={{
              background: bgStyle === 'dark'
                ? 'linear-gradient(135deg, #11100F 0%, #1F1C18 50%, #151412 100%)'
                : bgStyle === 'blur'
                ? 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)'
                : 'linear-gradient(135deg, #2D1810 0%, #1A0D08 100%)',
            }}
          >
            {/* Top Logo */}
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs tracking-widest uppercase text-white/70 font-semibold">
                {company?.company_name || ''}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/10 text-white/80">
                1920 × 1080 HD
              </span>
            </div>

            {/* Bottom Overlay: Name + Role */}
            <div className="space-y-1">
              <h2 className="font-sans text-3xl sm:text-4xl font-normal leading-tight">
                {selectedEmp?.full_name}
              </h2>
              <p className="text-sm font-sans text-white/80">
                {selectedEmp?.job_title}
              </p>
              <p className="text-xs font-mono text-brand-blue">
                {cardUrl}
              </p>
            </div>
          </div>

          <Button variant="ghost"
            type="button"
            onClick={() => alert(`Downloading high-resolution 1920x1080 virtual background for ${selectedEmp?.full_name}!`)}
            className="inline-flex items-center gap-2 py-3 px-5 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-ink hover:bg-charcoal shadow-sm transition-all cursor-pointer"
          >
            <Download size={14} />
            <span>Download Background for Zoom / Meet / Teams (PNG)</span>
          </Button>
        </div>
      )}

      {/* TAB 3: Event & Conference Badges */}
      {activeTab === 'badge' && (
        <div className="space-y-6">
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-hairline shadow-2xs max-w-xl">
            <h3 className="font-sans text-lg font-normal mb-1">
              Printable Event Badge Generator
            </h3>
            <p className="text-xs text-steel mb-6">
              Official pass format with lanyard hole punch marker, attendee role, and gate check-in barcode.
            </p>

            {/* Badge Card Mockup */}
            <div className="w-full max-w-xs mx-auto rounded-3xl p-6 bg-surface border-2 border-dashed border-brand-blue/40 text-center space-y-4 shadow-lg">
              {/* Lanyard Hole Marker */}
              <div className="w-12 h-2.5 rounded-full bg-black/10 mx-auto" />

              <span className="text-[10px] font-mono tracking-widest uppercase text-steel block">
                {company?.company_name || ''}
              </span>

              <div className="w-20 h-20 rounded-full p-1 border-2 border-brand-blue mx-auto overflow-hidden">
                <img
                  src={selectedEmp?.profile_photo_url || ''}
                  alt="Badge Portrait"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>

              <div>
                <h4 className="font-sans text-xl font-normal leading-tight">
                  {selectedEmp?.full_name}
                </h4>
                <p className="text-xs font-mono text-steel mt-0.5">
                  {selectedEmp?.job_title}
                </p>
                <span className="inline-block mt-2 px-3 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-brand-blue/15 text-brand-blue">
                  {selectedEmp?.event_details?.pass_role || ''}
                </span>
              </div>

              <div className="pt-2 border-t border-black/5 flex flex-col items-center">
                <div className="w-24 h-24 bg-white p-1 rounded-xl border mb-1">
                  <div className="w-full h-full flex items-center justify-center font-mono text-[9px] text-gray-400">
                    [GATE QR]
                  </div>
                </div>
                <span className="text-[9px] font-mono text-steel">
                  SCAN AT GATE FOR ACCESS
                </span>
              </div>
            </div>

            <div className="pt-6 flex items-center justify-center gap-3">
              <Button variant="ghost"
                type="button"
                onClick={() => alert(`Exporting print-ready PDF badge for ${selectedEmp?.full_name}!`)}
                className="inline-flex items-center gap-2 py-3 px-5 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-ink hover:bg-charcoal shadow-sm transition-all cursor-pointer"
              >
                <Download size={14} />
                <span>Export Print-Ready Badge (PDF)</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Embeddable Web Widget */}
      {activeTab === 'widget' && (
        <div className="space-y-6 max-w-2xl bg-white p-6 sm:p-8 rounded-2xl border border-hairline shadow-2xs">
          <div>
            <h3 className="font-sans text-lg font-normal text-ink">
              Embeddable Digital Card Widget
            </h3>
            <p className="text-xs text-steel mt-1 leading-relaxed">
              Drop this script into any website to embed an interactive badge that launches {selectedEmp?.full_name}&apos;s verified card modal on click.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider uppercase text-steel">
                Web Script Snippet
              </span>
              <Button variant="ghost"
                type="button"
                onClick={handleCopyWidget}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono bg-surface border border-hairline hover:bg-black/5"
              >
                {copiedWidget ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedWidget ? 'Copied' : 'Copy Snippet'}</span>
              </Button>
            </div>
            <pre className="p-3.5 rounded-xl bg-ink text-surface font-mono text-xs overflow-x-auto border border-black/10">
              <code>{widgetSnippet}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
