import React, { useState } from 'react';
import { 
  Building2, 
  ChevronDown, 
  Check, 
  Plus, 
  X, 
  Layers,
  Sparkles,
  Ticket,
  Home,
  Crown
} from 'lucide-react';
import { Organization, PlanTier, CardTheme, WorkspacePurpose, UserProfile, MemberRole } from '../../types';
import { dataStore } from '../../lib/store';
import { THEMES } from '../../utils/themes';

interface WorkspaceSwitcherProps {
  currentOrg: Organization;
  organizations: Organization[];
  currentUser?: UserProfile;
  userRole?: MemberRole;
  onSwitch: (orgId: string) => void;
  onRefresh: () => void;
}

export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({
  currentOrg,
  organizations,
  currentUser,
  userRole,
  onSwitch,
  onRefresh,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // New Workspace Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [purpose, setPurpose] = useState<WorkspacePurpose>('business');
  const [website, setWebsite] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#CC785C');
  const [secondaryColor, setSecondaryColor] = useState('#D97706');
  const [defaultBio, setDefaultBio] = useState('');
  const [defaultTheme, setDefaultTheme] = useState<CardTheme>('ivory');
  const [planTier, setPlanTier] = useState<PlanTier>('pro');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePurposeSelect = (p: WorkspacePurpose) => {
    setPurpose(p);
    switch (p) {
      case 'business':
        setDefaultTheme('ivory');
        setPrimaryColor('#CC785C');
        setSecondaryColor('#D97706');
        if (!name || name === 'SF Tech Summit 2026' || name === 'Prime Estates') {
          setName('Zuntra Digital');
          setSlug('zuntra');
          setDefaultBio('Engineering high-impact AI systems, resilient cloud platforms, and modern enterprise software.');
        }
        break;
      case 'event':
        setDefaultTheme('obsidian');
        setPrimaryColor('#D97706');
        setSecondaryColor('#CC785C');
        if (!name || name === 'Zuntra Digital' || name === 'Prime Estates') {
          setName('SF Tech Summit 2026');
          setSlug('sf-tech-summit');
          setDefaultBio('The premier global conference for frontier AI, autonomous systems, and neural cloud architectures.');
        }
        break;
      case 'product':
        setDefaultTheme('emerald');
        setPrimaryColor('#059669');
        setSecondaryColor('#10B981');
        if (!name || name === 'Zuntra Digital' || name === 'SF Tech Summit 2026') {
          setName('Prime Estates');
          setSlug('prime-estates');
          setDefaultBio('Exclusive modern residences, luxury architectural penthouses, and bespoke private estates.');
        }
        break;
      case 'creator':
        setDefaultTheme('indigo');
        setPrimaryColor('#6366F1');
        setSecondaryColor('#818CF8');
        if (!name || name === 'Zuntra Digital') {
          setName('Studio Prism & Creators');
          setSlug('studio-prism');
          setDefaultBio('Independent creative collective designing spatial experiences, generative identities, and 3D worlds.');
        }
        break;
    }
  };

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
      setError('Please provide a workspace name');
      return;
    }
    if (!slug.trim()) {
      setError('Please provide a unique workspace slug');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await dataStore.createWorkspace({
        name: name.trim(),
        slug: slug.trim(),
        purpose,
        logo_url: '',
        website: website.trim() || 'https://example.com',
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        default_bio: defaultBio.trim() || 'Professional digital cards and identity passes.',
        default_theme: defaultTheme,
        plan_tier: planTier,
        card_limit: planTier === 'enterprise' ? 100 : planTier === 'pro' ? 50 : 10,
      }, currentUser?.id);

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

  const getPurposeIcon = (p?: WorkspacePurpose) => {
    switch (p) {
      case 'event':
        return <Ticket size={12} className="text-[#D97706]" />;
      case 'product':
        return <Home size={12} className="text-[#059669]" />;
      case 'creator':
        return <Sparkles size={12} className="text-[#6366F1]" />;
      default:
        return <Building2 size={12} className="text-[#CC785C]" />;
    }
  };

  const getPurposeLabel = (p?: WorkspacePurpose) => {
    switch (p) {
      case 'event':
        return 'Event Passes';
      case 'product':
        return 'Real Estate / Showcase';
      case 'creator':
        return 'Creator / Portfolio';
      default:
        return 'Team Cards';
    }
  };

  return (
    <div className="relative">
      {/* 1-Click Workspace Selector Trigger */}
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl border border-[#E6DFD8] bg-[#FAF9F5] hover:bg-[#F2ECE4] hover:border-[#CC785C]/50 transition-all text-left cursor-pointer group shadow-2xs"
        title="Switch Workspace (1-click)"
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
              {userRole === 'owner' ? (
                <span className="text-[9px] font-mono uppercase px-1 py-0.2 rounded bg-[#141413] text-[#FAF9F5] font-bold shrink-0">
                  OWNER
                </span>
              ) : userRole === 'admin' ? (
                <span className="text-[9px] font-mono uppercase px-1 py-0.2 rounded bg-[#059669]/10 text-[#059669] border border-[#059669]/20 font-bold shrink-0">
                  ADMIN
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-[#8E8B82] truncate">
              {getPurposeIcon(currentOrg.purpose)}
              <span className="truncate">{getPurposeLabel(currentOrg.purpose)}</span>
            </div>
          </div>
        </div>
        <ChevronDown 
          size={14} 
          className={`text-[#8E8B82] transition-transform duration-200 shrink-0 ${dropdownOpen ? 'rotate-180 text-[#141413]' : ''}`} 
        />
      </button>

      {/* Notion / Slack Style Dropdown Menu */}
      {dropdownOpen && (
        <>
          <div 
            className="fixed inset-0 z-30" 
            onClick={() => setDropdownOpen(false)} 
          />
          <div className="absolute left-0 top-full mt-1.5 w-80 bg-white border border-[#E6DFD8] rounded-2xl shadow-xl z-40 overflow-hidden animate-fade-in divide-y divide-[#E6DFD8]">
            {/* Header */}
            <div className="px-3.5 py-2.5 bg-[#FAF9F5] flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8E8B82]">
                <Layers size={13} className="text-[#CC785C]" />
                <span>Workspaces ({organizations.length})</span>
              </div>
              <span className="text-[10px] text-[#6C6A64] font-mono">1-Click Switch</span>
            </div>

            {/* Organizations List */}
            <div className="max-h-72 overflow-y-auto p-1.5 space-y-1">
              {organizations.map((org) => {
                const isSelected = org.id === currentOrg.id;
                const isOrgOwner = org.owner_id === currentUser?.id;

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
                          className="w-7 h-7 rounded-lg object-contain bg-white border border-[#E6DFD8] p-0.5 shrink-0"
                        />
                      ) : (
                        <div 
                          style={{ backgroundColor: org.primary_color || '#141413' }}
                          className="w-7 h-7 rounded-lg text-[#FAF9F5] flex items-center justify-center font-serif text-[11px] font-bold shrink-0"
                        >
                          {org.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#141413] truncate">
                            {org.name}
                          </span>
                          {isOrgOwner && (
                            <Crown size={11} className="text-[#E6B447] shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#8E8B82]">
                          <span>/{org.slug}</span>
                          <span>•</span>
                          <span className="text-[#6C6A64]">{getPurposeLabel(org.purpose)}</span>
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

            {/* Create New Workspace Action */}
            <div className="p-2 bg-[#FAF9F5]">
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  setCreateModalOpen(true);
                  setError(null);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] text-xs font-semibold transition-all shadow-xs cursor-pointer"
              >
                <Plus size={14} />
                <span>+ Create New Workspace</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Create New Workspace Modal with Purpose Presets */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E6DFD8] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD8] bg-[#FAF9F5]">
              <div className="flex items-center gap-2">
                <Building2 size={18} className="text-[#CC785C]" />
                <div>
                  <h3 className="font-serif text-lg text-[#141413]">
                    Create New Workspace
                  </h3>
                  <span className="text-[11px] text-[#6C6A64]">
                    Add a dedicated workspace for your team, event, or product showcase.
                  </span>
                </div>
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

              {/* Workspace Purpose Selector (Matches prompt Way 1 examples) */}
              <div>
                <label className="block text-xs font-semibold text-[#3D3D3A] mb-1.5">
                  Workspace Purpose & Model *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handlePurposeSelect('business')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      purpose === 'business'
                        ? 'border-[#CC785C] bg-[#FAF9F5] shadow-xs'
                        : 'border-[#E6DFD8] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Building2 size={14} className="text-[#CC785C]" />
                      <span>B2B Team Cards</span>
                    </div>
                    <p className="text-[10px] text-[#6C6A64] mt-0.5 leading-snug">
                      e.g. Zuntra Digital employee business cards
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePurposeSelect('event')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      purpose === 'event'
                        ? 'border-[#D97706] bg-[#FAF9F5] shadow-xs'
                        : 'border-[#E6DFD8] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Ticket size={14} className="text-[#D97706]" />
                      <span>Event & Passes</span>
                    </div>
                    <p className="text-[10px] text-[#6C6A64] mt-0.5 leading-snug">
                      e.g. SF Tech Summit attendee & speaker passes
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePurposeSelect('product')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      purpose === 'product'
                        ? 'border-[#059669] bg-[#FAF9F5] shadow-xs'
                        : 'border-[#E6DFD8] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Home size={14} className="text-[#059669]" />
                      <span>Real Estate / Showcase</span>
                    </div>
                    <p className="text-[10px] text-[#6C6A64] mt-0.5 leading-snug">
                      e.g. Prime Estates showcase listings
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePurposeSelect('creator')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      purpose === 'creator'
                        ? 'border-[#6366F1] bg-[#FAF9F5] shadow-xs'
                        : 'border-[#E6DFD8] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Sparkles size={14} className="text-[#6366F1]" />
                      <span>Creator & Portfolio</span>
                    </div>
                    <p className="text-[10px] text-[#6C6A64] mt-0.5 leading-snug">
                      e.g. Studio Prism design & developer link cards
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Workspace Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Zuntra Digital, SF Tech Summit 2026, Prime Estates"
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
                    placeholder="sf-tech-summit"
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
                  placeholder="Describe your organization, conference, or product collection..."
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
