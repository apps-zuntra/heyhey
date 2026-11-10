import React, { useState } from 'react';
import { Save, Check, Building2, Palette, FileText, Users, UserCheck } from 'lucide-react';
import { CompanySettings } from '../../types';
import Button from '../common/Button';
import { ImageUpload } from '../common/ImageUpload';
import { isWorkspaceContainerName } from '../../utils/presentation';

interface CompanySettingsViewProps {
  settings: CompanySettings;
  onSave: (updated: Partial<CompanySettings>) => Promise<void>;
}

export const CompanySettingsView: React.FC<CompanySettingsViewProps> = ({
  settings,
  onSave,
}) => {
  const [accountMode, setAccountMode] = useState<'company' | 'individual'>(settings.account_mode || 'company');
  const [companyName, setCompanyName] = useState(
    settings.company_name && !isWorkspaceContainerName(settings.company_name)
      ? settings.company_name
      : ''
  );
  const [logoUrl, setLogoUrl] = useState(settings.logo_url || '');
  const [website, setWebsite] = useState(settings.website || '');
  const [primaryColor, setPrimaryColor] = useState(settings.primary_color || '#CC785C');
  const [secondaryColor, setSecondaryColor] = useState(settings.secondary_color || '#D97706');
  const [defaultBio, setDefaultBio] = useState(settings.default_bio || '');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    setError(null);
    try {
      await onSave({
        company_name: companyName.trim(),
        logo_url: logoUrl.trim(),
        website: website.trim(),
        primary_color: primaryColor.trim(),
        secondary_color: secondaryColor.trim(),
        default_bio: defaultBio.trim(),
        default_theme: settings.default_theme,
        account_mode: accountMode,
        card_settings: {
          indexable: settings.card_settings?.indexable ?? true,
          allowPublicQrDownload: settings.card_settings?.allowPublicQrDownload ?? true,
          showDirectCall: settings.card_settings?.showDirectCall ?? true,
          showWhatsApp: settings.card_settings?.showWhatsApp ?? true,
        },
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="pb-4 border-b border-hairline">
        <span className="text-[11px] font-mono uppercase tracking-widest text-steel">
          Workspace administration
        </span>
        <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">
          Brand & workspace
        </h1>
        <p className="text-xs sm:text-sm text-slate mt-1">
          Global branding, organization identities, default biographies, and card themes.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
          {error}
        </div>
      )}

      {savedSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
          <Check size={14} />
          <span>Company settings saved successfully</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Account Operating Mode */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-hairline shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-hairline text-xs font-mono uppercase tracking-wider text-steel">
            <UserCheck size={14} />
            <span>Account type</span>
          </div>

          <p className="text-xs text-slate">Switching changes which tools you see. Your cards and contacts are never deleted.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAccountMode('company')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                accountMode === 'company'
                  ? 'border-brand-blue bg-brand-blue/5 ring-1 ring-brand-blue'
                  : 'border-hairline bg-surface hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-xs text-ink flex items-center gap-1.5">
                  <Building2 size={14} className="text-brand-blue" />
                  Organisation account
                </span>
                {accountMode === 'company' && (
                  <span className="text-[10px] font-mono bg-brand-blue text-white px-1.5 py-0.5 rounded font-medium">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate leading-relaxed">
                For companies, schools, universities, hospitals and organisations: many people, shared branding, departments, roles and central contacts.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setAccountMode('individual')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                accountMode === 'individual'
                  ? 'border-brand-blue bg-brand-blue/5 ring-1 ring-brand-blue'
                  : 'border-hairline bg-surface hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-xs text-ink flex items-center gap-1.5">
                  <Users size={14} className="text-brand-blue" />
                  Individual account
                </span>
                {accountMode === 'individual' && (
                  <span className="text-[10px] font-mono bg-brand-blue text-white px-1.5 py-0.5 rounded font-medium">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate leading-relaxed">
                Your own digital card, contacts and QR sharing. Simple, with no team features.
              </p>
            </button>
          </div>
        </div>

        {/* Brand Identity */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-hairline shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-hairline text-xs font-mono uppercase tracking-wider text-steel">
            <Building2 size={14} />
            <span>Organization Branding</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="company-name" className="block text-xs font-medium text-charcoal mb-1.5">
                Company Name *
              </label>
              <input
                id="company-name"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Studio"
                className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
              />
              <p className="text-[10px] text-slate mt-1 font-sans">
                This company name will display on all digital business cards, email signatures, and virtual backgrounds.
              </p>
            </div>

            <div>
              <label htmlFor="company-website" className="block text-xs font-medium text-charcoal mb-1.5">
                Company Website
              </label>
              <input
                id="company-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://heyheyy.com"
                className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUpload
                isLogo
                label="Company Logo"
                description="Upload your company logo (PNG, SVG, or JPG). Displays on cards, headers, and exports."
                value={logoUrl}
                onChange={(url: string) => setLogoUrl(url)}
                shape="square"
                placeholderText="Upload company logo"
              />
            </div>
          </div>
        </div>

        {/* Brand Colors */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-hairline shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-hairline text-xs font-mono uppercase tracking-wider text-steel">
            <Palette size={14} />
            <span>Card Accent Palette</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="primary-color-text" className="block text-xs font-medium text-charcoal mb-1.5">
                Primary Brand Accent
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Primary brand accent, colour picker"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-10 h-10 rounded border border-hairline cursor-pointer p-0.5 bg-transparent"
                />
                <input
                  id="primary-color-text"
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="flex-1 h-10 px-3 text-xs sm:text-sm font-mono bg-surface border border-hairline rounded-lg text-ink"
                />
              </div>
              <p className="text-[11px] text-steel mt-1">
                Used for card top header stripe and titles. Default: #CC785C (warm coral).
              </p>
            </div>

            <div>
              <label htmlFor="secondary-color-text" className="block text-xs font-medium text-charcoal mb-1.5">
                Secondary Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Secondary accent colour, colour picker"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="w-10 h-10 rounded border border-hairline cursor-pointer p-0.5 bg-transparent"
                />
                <input
                  id="secondary-color-text"
                  type="text"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="flex-1 h-10 px-3 text-xs sm:text-sm font-mono bg-surface border border-hairline rounded-lg text-ink"
                />
              </div>
              <p className="text-[11px] text-steel mt-1">
                Used for highlights and badges. Default: #D97706 (subtle amber).
              </p>
            </div>
          </div>
        </div>


        {/* Default Bio */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-hairline shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-hairline text-xs font-mono uppercase tracking-wider text-steel">
            <FileText size={14} />
            <span>Default Bio / Template</span>
          </div>

          <div>
            <label htmlFor="default-bio" className="block text-xs font-medium text-charcoal mb-1.5">
              Default Employee Biography
            </label>
            <textarea
              id="default-bio"
              rows={3}
              value={defaultBio}
              onChange={(e) => setDefaultBio(e.target.value)}
              placeholder="Building next-generation digital experiences and enterprise platforms."
              className="w-full p-3 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
            />
            <p className="text-[11px] text-steel mt-1">
              Automatically pre-fills the bio field when onboarding a new employee.
            </p>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {savedSuccess && (
            <span className="text-xs text-[#065F46] flex items-center gap-1 font-medium">
              <Check size={14} />
              <span>Settings updated successfully</span>
            </span>
          )}
          <Button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-ink text-surface hover:bg-charcoal transition-colors text-xs font-medium uppercase tracking-wider disabled:opacity-50 cursor-pointer flex items-center gap-2"
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </Button>
        </div>
      </form>
    </div>
  );
};
