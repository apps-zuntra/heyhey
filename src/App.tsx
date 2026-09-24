import React, { useState, useEffect } from 'react';
import { PublicCard } from './components/card/PublicCard';
import { AdminLayout } from './components/admin/AdminLayout';
import { 
  CreditCard, 
  Shield, 
  ExternalLink, 
  ArrowRight,
  Ticket,
  ShoppingBag,
  Palette,
  Layers,
  Sparkles
} from 'lucide-react';
import { dataStore } from './lib/store';
import { Employee, CompanySettings, Organization, CardType } from './types';
import { LoginPage } from './components/auth/LoginPage';

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [sampleEmployees, setSampleEmployees] = useState<Employee[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [activeArchetype, setActiveArchetype] = useState<string>('all');

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    dataStore.getEmployees().then(setSampleEmployees);
    dataStore.getOrganizations().then(setOrganizations);
    dataStore.getCompanySettings().then(setCompany);
  }, []);

  // Public Card Route: /card/:slug
  if (currentPath.startsWith('/card/')) {
    const slug = currentPath.replace('/card/', '').split('/')[0];
    return <PublicCard slug={slug} />;
  }

  // Account Authentication Route: /login or /signup
  if (currentPath === '/login' || currentPath === '/signup') {
    return (
      <LoginPage 
        onSuccess={() => {
          window.history.pushState({}, '', '/admin');
          setCurrentPath('/admin');
        }} 
      />
    );
  }

  // Admin Portal Route: /admin
  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    return <AdminLayout />;
  }

  const filteredCards = sampleEmployees.filter((c) => {
    if (activeArchetype === 'all') return true;
    return (c.card_type || 'business') === activeArchetype;
  });

  const getArchetypeIcon = (type?: CardType) => {
    switch (type) {
      case 'event_pass':
        return <Ticket size={13} className="text-amber-600" />;
      case 'product_showcase':
        return <ShoppingBag size={13} className="text-emerald-600" />;
      case 'creator':
        return <Palette size={13} className="text-indigo-600" />;
      default:
        return <CreditCard size={13} className="text-[#CC785C]" />;
    }
  };

  const getArchetypeBadgeClass = (type?: CardType) => {
    switch (type) {
      case 'event_pass':
        return 'bg-amber-500/10 text-amber-700 border-amber-500/30';
      case 'product_showcase':
        return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30';
      case 'creator':
        return 'bg-indigo-500/10 text-indigo-700 border-indigo-500/30';
      default:
        return 'bg-[#F5F0E8] text-[#8E8B82] border-[#E6DFD8]';
    }
  };

  // Root Homepage / SaaS Portal Gateway
  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#141413] flex flex-col justify-between font-sans">
      {/* Top Navigation Bar */}
      <header className="border-b border-[#E6DFD8] bg-[#FFFFFF]/80 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-sm font-semibold shadow-2xs">
              Z
            </div>
            <div>
              <span className="font-serif text-base text-[#141413] leading-none block">
                Zuntra SaaS Platform
              </span>
              <span className="text-[10px] font-mono tracking-widest uppercase text-[#8E8B82]">
                Multi-Tenant Digital Identity & Passes
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="/login"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#141413] hover:text-[#CC785C] bg-[#FAF9F5] border border-[#E6DFD8] hover:border-[#CC785C] rounded-xl transition-colors cursor-pointer shadow-2xs"
            >
              <span>Sign In</span>
            </a>
            {sampleEmployees[0] && (
              <a
                href={`/card/${sampleEmployees[0].slug}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#141413] hover:text-[#CC785C] bg-[#FAF9F5] border border-[#E6DFD8] hover:border-[#141413] rounded-xl transition-colors cursor-pointer shadow-2xs"
              >
                <CreditCard size={14} className="text-[#CC785C]" />
                <span>Sample Card</span>
              </a>
            )}
            <a
              href="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium uppercase tracking-wider text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <Shield size={14} />
              <span>Admin Console</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Full-Width Content Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 lg:px-12 py-10 lg:py-16">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-14 border-b border-[#E6DFD8]">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-[#CC785C] block">
                Multi-Tenant SaaS Engine
              </span>
              <span className="text-[10px] font-mono uppercase bg-[#141413] text-[#FAF9F5] px-2 py-0.5 rounded-full font-bold">
                {organizations.length} Workspaces Active
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-[#141413] font-normal tracking-tight leading-[1.1] mb-5">
              One engine for B2B team cards, conference passes, product showcases, and creator portfolios.
            </h1>
            <p className="text-sm sm:text-base text-[#6C6A64] max-w-2xl leading-relaxed mb-8">
              A complete white-label SaaS product. Companies can create isolated branded workspaces, issue custom NFC cards & scannable passes, capture inbound leads, and configure per-channel privacy.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/admin"
                className="px-5 py-3 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2 shadow-xs"
              >
                <span>Launch SaaS Admin Portal</span>
                <ArrowRight size={14} />
              </a>

              <a
                href="/card/dr-aris-thorne"
                className="px-4 py-3 rounded-xl bg-white border border-[#E6DFD8] hover:border-[#141413] text-[#141413] text-xs font-medium tracking-wide transition-colors inline-flex items-center gap-2 shadow-2xs"
              >
                <Ticket size={14} className="text-amber-600" />
                <span>Event Pass Preview</span>
              </a>

              <a
                href="/card/villa-bellagio"
                className="px-4 py-3 rounded-xl bg-white border border-[#E6DFD8] hover:border-[#141413] text-[#141413] text-xs font-medium tracking-wide transition-colors inline-flex items-center gap-2 shadow-2xs"
              >
                <ShoppingBag size={14} className="text-emerald-600" />
                <span>Product Showcase Preview</span>
              </a>
            </div>
          </div>

          {/* SaaS Core Capabilities Grid */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl shadow-2xs">
              <div className="text-xs font-mono text-[#CC785C] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Layers size={13} />
                <span>Multi-Tenancy</span>
              </div>
              <div className="font-serif text-lg text-[#141413]">Tenant Isolated</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Independent workspaces, branding, team cards & leads.</p>
            </div>
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl shadow-2xs">
              <div className="text-xs font-mono text-[#D97706] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Ticket size={13} />
                <span>Versatile</span>
              </div>
              <div className="font-serif text-lg text-[#141413]">4 Archetypes</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Business cards, event badges, product showcases & bio.</p>
            </div>
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl shadow-2xs">
              <div className="text-xs font-mono text-[#059669] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Shield size={13} />
                <span>Privacy</span>
              </div>
              <div className="font-serif text-lg text-[#141413]">Granular Access</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Per-channel visibility and vCard address book protection.</p>
            </div>
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl shadow-2xs">
              <div className="text-xs font-mono text-[#6366F1] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Sparkles size={13} />
                <span>Capture</span>
              </div>
              <div className="font-serif text-lg text-[#141413]">Lead Exchange</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Direct two-way contact capture & tour inquiries.</p>
            </div>
          </div>
        </div>

        {/* Live Cards Directory with Archetype Switcher */}
        <div className="pt-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif text-2xl text-[#141413]">
                Live Showcase Directory
              </h2>
              <p className="text-xs text-[#8E8B82]">
                Explore live mobile digital cards across organizations and use cases.
              </p>
            </div>

            {/* Archetype Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-xl border border-[#E6DFD8] shadow-2xs">
              <button
                onClick={() => setActiveArchetype('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeArchetype === 'all'
                    ? 'bg-[#141413] text-[#FAF9F5]'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                All Cards ({sampleEmployees.length})
              </button>
              <button
                onClick={() => setActiveArchetype('business')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeArchetype === 'business'
                    ? 'bg-[#141413] text-[#FAF9F5]'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                <CreditCard size={12} />
                <span>Business</span>
              </button>
              <button
                onClick={() => setActiveArchetype('event_pass')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeArchetype === 'event_pass'
                    ? 'bg-[#141413] text-[#FAF9F5]'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                <Ticket size={12} />
                <span>Event Passes</span>
              </button>
              <button
                onClick={() => setActiveArchetype('product_showcase')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeArchetype === 'product_showcase'
                    ? 'bg-[#141413] text-[#FAF9F5]'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                <ShoppingBag size={12} />
                <span>Products</span>
              </button>
              <button
                onClick={() => setActiveArchetype('creator')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeArchetype === 'creator'
                    ? 'bg-[#141413] text-[#FAF9F5]'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                <Palette size={12} />
                <span>Creators</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredCards.map((emp) => (
              <a
                key={emp.id}
                href={`/card/${emp.slug}`}
                className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#E6DFD8] hover:border-[#141413] transition-all group block shadow-2xs hover:shadow-xs"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded border font-semibold flex items-center gap-1 ${getArchetypeBadgeClass(emp.card_type)}`}>
                    {getArchetypeIcon(emp.card_type)}
                    <span>{emp.card_type ? emp.card_type.replace('_', ' ') : 'business'}</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#8E8B82]">
                    {emp.employee_id}
                  </span>
                </div>

                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#FAF9F5] border border-[#E6DFD8] shrink-0 p-0.5">
                    {emp.profile_photo_url ? (
                      <img
                        src={emp.profile_photo_url}
                        alt={emp.full_name}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-serif text-sm font-semibold rounded-lg bg-[#141413] text-[#FAF9F5]">
                        {emp.full_name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-xs text-[#141413] truncate group-hover:text-[#CC785C] transition-colors">
                      {emp.full_name}
                    </div>
                    <div className="text-[11px] text-[#6C6A64] truncate">
                      {emp.job_title}
                    </div>
                    {emp.card_type === 'product_showcase' && emp.product_details?.price_label && (
                      <div className="text-[10px] font-mono text-emerald-600 font-bold">
                        {emp.product_details.price_label}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-[#8E8B82] pt-2.5 border-t border-[#F5F0E8]">
                  <span className="truncate">/card/{emp.slug}</span>
                  <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#141413] shrink-0 ml-1" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </main>

      {/* Normal Full-Width Footer */}
      <footer className="border-t border-[#E6DFD8] bg-[#FFFFFF] py-6">
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E8B82]">
          <p>
            © {new Date().getFullYear()} {company?.company_name || 'Zuntra Digital'}. Multi-Tenant SaaS Platform.
          </p>
          <div className="flex items-center gap-6">
            <a href="/admin" className="hover:text-[#141413] transition-colors">Admin Console</a>
            <span className="text-[#E6DFD8]">•</span>
            <span className="font-mono text-[11px]">SaaS Multi-Tenancy Architecture</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
