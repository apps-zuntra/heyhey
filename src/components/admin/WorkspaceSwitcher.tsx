import React, { useState } from 'react';
import { 
  Building2, 
  ChevronDown, 
  Check, 
  Plus, 
  X, 
  Layers
} from 'lucide-react';
import { Organization, PlanTier, CardTheme } from '../../types';
import { dataStore } from '../../lib/store';
import { THEMES } from '../../utils/themes';

interface WorkspaceSwitcherProps {
  currentOrg: Organization;
  organizations: Organization[];
  onSwitch: (orgId: string) => void;
  onRefresh: () => void;
}

export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({
  currentOrg,
  organizations,
  onSwitch,
  onRefresh,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // New Org Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [website, setWebsite] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#CC785C');
  const [secondaryColor] = useState('#D97706');
  const [defaultBio, setDefaultBio] = useState('');
  const [defaultTheme, setDefaultTheme] = useState<CardTheme>('ivory');
  const [planTier, setPlanTier] = useState<PlanTier>('pro');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    const generated = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');
    setSlug(generated);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a company / organization name');
      return;
    }
    if (!slug.trim()) {
      setError('Please provide a unique workspace slug');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await dataStore.createOrganization({
        name: name.trim(),
        slug: slug.trim(),
        logo_url: '',
        website: website.trim() || 'https://example.com',
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        default_bio: defaultBio.trim() || 'Professional digital cards and identity passes.',
        default_theme: defaultTheme,
        plan_tier: planTier,
        card_limit: planTier === 'enterprise' ? 100 : planTier === 'pro' ? 50 : 10,
      });

      setCreateModalOpen(false);
      setName('');
      setSlug('');
      setWebsite('');
      setDefaultBio('');
      onSwitch(created.id);
      onRefresh();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to create workspace');
    } finally {
      setSubmitting(false);
    }
  };

  const getTierBadgeStyle = (tier?: PlanTier) => {
    switch (tier) {
      case 'enterprise':
        return 'bg-[#141413] text-[#FAF9F5] border-[#252320]';
      case 'pro':
        return 'bg-[#CC785C]/10 text-[#CC785C] border-[#CC785C]/30';
      default:
        return 'bg-[#F5F0E8] text-[#8E8B82] border-[#E6DFD8]';
    }
  };

  return (
    <div className="relative">
      {/* Workspace Selector Trigger */}
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl border border-[#E6DFD8] bg-[#FAF9F5] hover:bg-[#F2ECE4] hover:border-[#CC785C]/50 transition-all text-left cursor-pointer group shadow-2xs"
        title="Switch Workspace / Organization"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {currentOrg.logo_url ? (
            <img
              src={currentOrg.logo_url}
              alt={currentOrg.name}
              className="w-7 h-7 rounded-lg object-contain bg-white border border-[#E6DFD8] p-0.5 shrink-0"
            />
          ) : (
            <div 
              style={{ backgroundColor: currentOrg.primary_color || '#141413' }}
              className="w-7 h-7 rounded-lg text-[#FAF9F5] flex items-center justify-center font-serif text-xs font-bold shrink-0 shadow-2xs"
            >
              {currentOrg.name ? currentOrg.name.charAt(0).toUpperCase() : 'Z'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-xs font-medium text-[#141413] truncate block">
                {currentOrg.name}
              </span>
              <span className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.2 rounded border font-semibold ${getTierBadgeStyle(currentOrg.plan_tier)}`}>
                {currentOrg.plan_tier || 'STARTER'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#8E8B82] block truncate">
              /{currentOrg.slug}
            </span>
          </div>
        </div>
        <ChevronDown 
          size={14} 
          className={`text-[#8E8B82] transition-transform duration-200 shrink-0 ${dropdownOpen ? 'rotate-180 text-[#141413]' : ''}`} 
        />
      </button>

      {/* Dropdown Menu */}
      {dropdownOpen && (
        <>
          <div 
            className="fixed inset-0 z-30" 
            onClick={() => setDropdownOpen(false)} 
          />
          <div className="absolute left-0 top-full mt-1.5 w-72 bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl shadow-xl z-40 overflow-hidden animate-fade-in divide-y divide-[#E6DFD8]">
            {/* Header */}
            <div className="px-3.5 py-2.5 bg-[#FAF9F5] flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8E8B82]">
                <Layers size={13} className="text-[#CC785C]" />
                <span>Workspaces ({organizations.length})</span>
              </div>
              <span className="text-[10px] text-[#6C6A64]">Multi-Tenant</span>
            </div>

            {/* Organizations List */}
            <div className="max-h-60 overflow-y-auto p-1.5 space-y-1">
              {organizations.map((org) => {
                const isSelected = org.id === currentOrg.id;
                return (
                  <button
                    key={org.id}
                    onClick={() => {
                      onSwitch(org.id);
                      setDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5F0E8] border border-[#E6DFD8]'
                        : 'hover:bg-[#FAF9F5] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {org.logo_url ? (
                        <img
                          src={org.logo_url}
                          alt={org.name}
                          className="w-6 h-6 rounded-md object-contain bg-white border border-[#E6DFD8] p-0.5 shrink-0"
                        />
                      ) : (
                        <div 
                          style={{ backgroundColor: org.primary_color || '#141413' }}
                          className="w-6 h-6 rounded-md text-[#FAF9F5] flex items-center justify-center font-serif text-[10px] font-bold shrink-0"
                        >
                          {org.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#141413] truncate">
                          {org.name}
                        </div>
                        <div className="text-[10px] font-mono text-[#8E8B82] truncate">
                          /{org.slug}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check size={14} className="text-[#CC785C] shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Add New Organization / Workspace Action */}
            <div className="p-1.5 bg-[#FAF9F5]">
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  setCreateModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] text-xs font-medium transition-all shadow-xs cursor-pointer"
              >
                <Plus size={13} />
                <span>Create New Workspace</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Create New Workspace Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD8] bg-[#FAF9F5]">
              <div className="flex items-center gap-2">
                <Building2 size={18} className="text-[#CC785C]" />
                <h3 className="font-serif text-lg text-[#141413]">
                  Create Organization Workspace
                </h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6C6A64] hover:text-[#141413] hover:bg-[#EFE9DE] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Company / Organization Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Acme Innovations, Apex Summit"
                  className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    Workspace URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="acme-corp"
                    className="w-full h-10 px-3 text-xs font-mono bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    Subscription Tier
                  </label>
                  <select
                    value={planTier}
                    onChange={(e) => setPlanTier(e.target.value as PlanTier)}
                    className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  >
                    <option value="starter">Starter (10 cards)</option>
                    <option value="pro">Pro (50 cards)</option>
                    <option value="enterprise">Enterprise (Unlimited)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Official Website
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    Brand Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-10 h-10 rounded-lg border border-[#E6DFD8] cursor-pointer p-0.5 bg-white"
                    />
                    <span className="text-xs font-mono text-[#6C6A64]">{primaryColor}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    Default Card Theme
                  </label>
                  <select
                    value={defaultTheme}
                    onChange={(e) => setDefaultTheme(e.target.value as CardTheme)}
                    className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  >
                    {Object.values(THEMES).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Default Organization Bio
                </label>
                <textarea
                  rows={2}
                  value={defaultBio}
                  onChange={(e) => setDefaultBio(e.target.value)}
                  placeholder="Describe your organization / initiative..."
                  className="w-full p-2.5 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
              </div>

              <div className="pt-3 border-t border-[#E6DFD8] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#6C6A64] hover:text-[#141413] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Creating Workspace...' : 'Create Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
