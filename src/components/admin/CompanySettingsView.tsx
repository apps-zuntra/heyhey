import React, { useState } from 'react';
import { Save, Check, Building2, Palette, FileText, Sparkles } from 'lucide-react';
import { CompanySettings, CardTheme } from '../../types';
import { THEMES } from '../../utils/themes';
import Button from '../common/Button';

interface CompanySettingsViewProps {
  settings: CompanySettings;
  onSave: (updated: Partial<CompanySettings>) => Promise<void>;
}

export const CompanySettingsView: React.FC<CompanySettingsViewProps> = ({
  settings,
  onSave,
}) => {
  const [companyName, setCompanyName] = useState(settings.company_name);
  const [logoUrl, setLogoUrl] = useState(settings.logo_url || '');
  const [website, setWebsite] = useState(settings.website || '');
  const [primaryColor, setPrimaryColor] = useState(settings.primary_color || '#CC785C');
  const [secondaryColor, setSecondaryColor] = useState(settings.secondary_color || '#D97706');
  const [defaultBio, setDefaultBio] = useState(settings.default_bio || '');
  const [defaultTheme, setDefaultTheme] = useState<CardTheme>(settings.default_theme || 'ivory');

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    try {
      await onSave({
        company_name: companyName.trim(),
        logo_url: logoUrl.trim(),
        website: website.trim(),
        primary_color: primaryColor.trim(),
        secondary_color: secondaryColor.trim(),
        default_bio: defaultBio.trim(),
        default_theme: defaultTheme,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="pb-4 border-b border-[#E6DFD8]">
        <span className="text-[11px] font-mono uppercase tracking-widest text-[#8E8B82]">
          Platform Configuration
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal tracking-tight mt-0.5">
          Company Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
          Global branding, organization identities, default biographies, and card themes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Brand Identity */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-[#E6DFD8] shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E6DFD8] text-xs font-mono uppercase tracking-wider text-[#8E8B82]">
            <Building2 size={14} />
            <span>Organization Branding</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Zuntra Digital"
                className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                Company Website
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://zuntradigital.com"
                className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-medium text-[#3D3D3A]">
                Company Logo Picture Address / URL
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="flex-1 h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
                {logoUrl && (
                  <div className="h-10 px-3 rounded-lg border border-[#E6DFD8] overflow-hidden bg-[#FAF9F5] shrink-0 flex items-center justify-center">
                    <img
                      src={logoUrl}
                      alt="Logo preview"
                      className="max-h-8 max-w-[130px] w-auto object-contain"
                    />
                  </div>
                )}
              </div>
              <p className="text-[11px] text-[#8E8B82]">
                Direct picture address to your company logo (PNG, SVG, or JPG).
              </p>
            </div>
          </div>
        </div>

        {/* Brand Colors */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-[#E6DFD8] shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E6DFD8] text-xs font-mono uppercase tracking-wider text-[#8E8B82]">
            <Palette size={14} />
            <span>Card Accent Palette</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                Primary Brand Accent
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-10 h-10 rounded border border-[#E6DFD8] cursor-pointer p-0.5 bg-transparent"
                />
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="flex-1 h-10 px-3 text-xs sm:text-sm font-mono bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg text-[#141413]"
                />
              </div>
              <p className="text-[11px] text-[#8E8B82] mt-1">
                Used for card top header stripe and titles. Default: #CC785C (warm coral).
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                Secondary Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="w-10 h-10 rounded border border-[#E6DFD8] cursor-pointer p-0.5 bg-transparent"
                />
                <input
                  type="text"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="flex-1 h-10 px-3 text-xs sm:text-sm font-mono bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg text-[#141413]"
                />
              </div>
              <p className="text-[11px] text-[#8E8B82] mt-1">
                Used for highlights and badges. Default: #D97706 (subtle amber).
              </p>
            </div>
          </div>
        </div>

        {/* Organization Default Background Theme */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-[#E6DFD8] shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E6DFD8] text-xs font-mono uppercase tracking-wider text-[#8E8B82]">
            <Sparkles size={14} />
            <span>Organization Default Background Theme</span>
          </div>

          <p className="text-xs text-[#6C6A64]">
            Select the organization-wide default card background theme. Themes are set and controlled exclusively in this admin portal.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {Object.values(THEMES).map((t) => (
              <Button
                key={t.id}
                type="button"
                onClick={() => setDefaultTheme(t.id)}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center gap-2.5 ${
                  defaultTheme === t.id
                    ? 'border-[#141413] bg-[#FAF9F5] ring-2 ring-[#CC785C]/30 shadow-xs'
                    : 'border-[#E6DFD8] bg-white hover:bg-[#FAF9F5]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                  style={{ backgroundColor: t.accent }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#141413] truncate">{t.name}</p>
                  <p className="text-[10px] text-[#8E8B82] truncate">{t.subtitle}</p>
                </div>
              </Button>
            ))}
          </div>
        </div>

        {/* Default Bio */}
        <div className="bg-[#FFFFFF] p-6 rounded-xl border border-[#E6DFD8] shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E6DFD8] text-xs font-mono uppercase tracking-wider text-[#8E8B82]">
            <FileText size={14} />
            <span>Default Bio / Template</span>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
              Default Employee Biography
            </label>
            <textarea
              rows={3}
              value={defaultBio}
              onChange={(e) => setDefaultBio(e.target.value)}
              placeholder="Building next-generation digital experiences and enterprise platforms."
              className="w-full p-3 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
            />
            <p className="text-[11px] text-[#8E8B82] mt-1">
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
            className="px-5 py-2.5 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] transition-colors text-xs font-medium uppercase tracking-wider disabled:opacity-50 cursor-pointer flex items-center gap-2"
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </Button>
        </div>
      </form>
    </div>
  );
};
