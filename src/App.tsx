import React, { useState, useEffect } from 'react';
import { PublicCard } from './components/card/PublicCard';
import { AdminLayout } from './components/admin/AdminLayout';
import { CreditCard, Shield, ExternalLink, ArrowRight } from 'lucide-react';
import { dataStore } from './lib/store';
import { Employee, CompanySettings } from './types';

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [sampleEmployees, setSampleEmployees] = useState<Employee[]>([]);
  const [company, setCompany] = useState<CompanySettings | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    dataStore.getEmployees().then(setSampleEmployees);
    dataStore.getCompanySettings().then(setCompany);
  }, []);

  // Public Employee Card Route: /card/:slug
  if (currentPath.startsWith('/card/')) {
    const slug = currentPath.replace('/card/', '').split('/')[0];
    return <PublicCard slug={slug} />;
  }

  // Admin Portal Route: /admin
  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    return <AdminLayout />;
  }

  // Root Homepage / Portal Gateway
  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#141413] flex flex-col justify-between">
      {/* Top Navigation Bar */}
      <header className="border-b border-[#E6DFD8] bg-[#FFFFFF]/80 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-sm font-semibold">
              Z
            </div>
            <div>
              <span className="font-serif text-base text-[#141413] leading-none block">
                {company?.company_name || 'Zuntra Digital'}
              </span>
              <span className="text-[10px] font-mono tracking-widest uppercase text-[#8E8B82]">
                Corporate Card Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {sampleEmployees[0] && (
              <a
                href={`/card/${sampleEmployees[0].slug}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#141413] hover:text-[#CC785C] bg-[#FAF9F5] border border-[#E6DFD8] hover:border-[#141413] rounded-lg transition-colors cursor-pointer"
              >
                <CreditCard size={14} className="text-[#CC785C]" />
                <span>Live Card Preview</span>
              </a>
            )}
            <a
              href="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium uppercase tracking-wider text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] rounded-lg transition-colors cursor-pointer shadow-xs"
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
            <span className="text-xs font-mono uppercase tracking-widest text-[#CC785C] mb-3 block">
              Enterprise Digital Identity Platform
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-[#141413] font-normal tracking-tight leading-[1.1] mb-5">
              Professional employee visiting cards translated into a warm digital experience.
            </h1>
            <p className="text-sm sm:text-base text-[#6C6A64] max-w-2xl leading-relaxed mb-8">
              Every team member receives a verified mobile digital business card with dynamic QR codes, instant vCard contact downloading, NFC chip tap compatibility, and privacy-first analytics.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/admin"
                className="px-5 py-3 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2 shadow-xs"
              >
                <span>Open Admin Dashboard</span>
                <ArrowRight size={14} />
              </a>

              {sampleEmployees[0] && (
                <a
                  href={`/card/${sampleEmployees[0].slug}`}
                  className="px-5 py-3 rounded-xl bg-[#FFFFFF] border border-[#E6DFD8] hover:border-[#141413] text-[#141413] text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
                >
                  <CreditCard size={14} className="text-[#CC785C]" />
                  <span>Preview Employee Card ({sampleEmployees[0].full_name})</span>
                </a>
              )}
            </div>
          </div>

          {/* Quick Key Highlights Grid */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs">
              <div className="text-xs font-mono text-[#CC785C] uppercase tracking-wider mb-1">Mobile Format</div>
              <div className="font-serif text-lg text-[#141413]">One Viewport</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Zero scrolling on iPhone & Android screens.</p>
            </div>
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs">
              <div className="text-xs font-mono text-[#5DB872] uppercase tracking-wider mb-1">Hardware</div>
              <div className="font-serif text-lg text-[#141413]">NFC Tap Ready</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Tap physical bamboo/metal cards without any app.</p>
            </div>
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs">
              <div className="text-xs font-mono text-[#3B82F6] uppercase tracking-wider mb-1">Standards</div>
              <div className="font-serif text-lg text-[#141413]">RFC 6350 vCard</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Saves directly to iOS & Google Contacts.</p>
            </div>
            <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs">
              <div className="text-xs font-mono text-[#D97706] uppercase tracking-wider mb-1">Atmosphere</div>
              <div className="font-serif text-lg text-[#141413]">21st.dev Aurora</div>
              <p className="text-[11px] text-[#8E8B82] mt-1">Subtle ambient light and harmonic curves.</p>
            </div>
          </div>
        </div>

        {/* Live Employee Cards Directory */}
        <div className="pt-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-serif text-2xl text-[#141413]">
                Active Employee Cards Directory
              </h2>
              <p className="text-xs text-[#8E8B82]">
                Click any employee card to experience their live mobile visiting card.
              </p>
            </div>
            <span className="text-xs font-mono text-[#8E8B82] bg-[#FFFFFF] border border-[#E6DFD8] px-2.5 py-1 rounded-full">
              {sampleEmployees.length} cards active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sampleEmployees.map((emp) => (
              <a
                key={emp.id}
                href={`/card/${emp.slug}`}
                className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#E6DFD8] hover:border-[#141413] transition-all group block shadow-2xs hover:shadow-xs"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-[#FAF9F5] border border-[#E6DFD8] shrink-0 p-0.5">
                    {emp.profile_photo_url ? (
                      <img
                        src={emp.profile_photo_url}
                        alt={emp.full_name}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-serif text-sm font-semibold rounded-full bg-[#141413] text-[#FAF9F5]">
                        {emp.full_name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-xs text-[#141413] truncate group-hover:text-[#CC785C] transition-colors">
                      {emp.full_name}
                    </div>
                    <div className="text-[11px] text-[#6C6A64] truncate">
                      {emp.job_title}
                    </div>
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
            © {new Date().getFullYear()} {company?.company_name || 'Zuntra Digital'}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a href="/admin" className="hover:text-[#141413] transition-colors">Admin Console</a>
            <span className="text-[#E6DFD8]">•</span>
            <span className="font-mono text-[11px]">Claude Warm Ivory & Obsidian Dark Theme</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

