import { useState } from 'react';
import { BUSINESS_CARD_TEMPLATE_IDS, TEMPLATES_CATALOG } from '../../utils/card-templates';
import { Employee, CompanySettings, CardTemplateId } from '../../types';
import { PublicCard } from '../card/PublicCard';
import { TemplateMiniature } from '../card/gallery/TemplateGalleryModal';
import { BusinessCardEditorModal } from '../admin/creation/BusinessCardEditorModal';
import { BannerEditorModal } from '../admin/creation/BannerEditorModal';
import { SignatureBannerEditorModal } from '../admin/creation/SignatureBannerEditorModal';
import { MarketingNav } from '../marketing/MarketingNav';
import { MarketingFooter } from '../marketing/MarketingFooter';
import { Sparkles, Palette, Check } from 'lucide-react';

const company: CompanySettings = {
  id: 'sample',
  company_name: 'FORM & FIELD',
  logo_url: '',
  website: '',
  primary_color: '#0F172A',
  secondary_color: '#38BDF8',
  default_bio: '',
};

const sample: Employee = {
  id: 'sample',
  employee_id: 'sample',
  full_name: 'Alex Morgan',
  slug: 'sample-alex-morgan',
  job_title: 'Design Director & Creative Partner',
  department_id: '',
  bio: 'I help ambitious teams turn complex ideas into thoughtful brands and digital experiences. Always curious about what we could make together.',
  email: 'alex@example.com',
  phone: '+1 (415) 890-2341',
  linkedin_url: 'https://linkedin.com/in/alexmorgan',
  website_url: 'https://alexmorgan.design',
  whatsapp_number: '',
  profile_photo_url: '/marketing/assets/marcus.jpg',
  location: 'London & San Francisco',
  is_active: true,
  created_at: '',
  updated_at: '',
  card_template: 'minimal',
  card_type: 'business',
};

const templates = TEMPLATES_CATALOG.filter((template) =>
  BUSINESS_CARD_TEMPLATE_IDS.includes(template.id)
);

export function DesignStudio() {
  const initial = new URLSearchParams(window.location.search).get('template');
  const [template, setTemplate] = useState<CardTemplateId>(
    templates.find((item) => item.id === initial)?.id || 'minimal'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [person, setPerson] = useState(sample);
  const [modal, setModal] = useState('');
  const employee: Employee = { ...person, card_template: template, card_type: 'business' };
  const selectedTemplate = templates.find((item) => item.id === template);

  const filteredTemplates = templates.filter((t) => {
    if (selectedCategory === 'all') return true;
    return t.category === selectedCategory;
  });

  const save = async (data: Partial<Employee>) => {
    setPerson((previous) => ({ ...previous, ...data }));
    if (data.card_template) setTemplate(data.card_template);
    setModal('');
  };

  return (
    <div className="marketing min-h-screen bg-white text-ink flex flex-col font-sans">
      <MarketingNav />

      <main className="flex-1 bg-surface-soft border-b border-hairline py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 grid lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Template Catalog & Customization */}
          <section className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-hairline text-xs font-semibold text-slate shadow-2xs">
                <Sparkles size={14} className="text-brand-blue" />
                <span>Card Template Studio · 20+ Visual Layouts</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-ink leading-tight">
                Craft an identity<br />that commands attention.
              </h1>
              <p className="text-base text-slate max-w-xl leading-relaxed">
                Choose a high-craft native layout. Customise typography, brand accents, portrait framing, and direct action channels in real-time.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {[
                { id: 'all', label: 'All Templates' },
                { id: 'professional', label: 'Executive' },
                { id: 'creative', label: 'Creative' },
                { id: 'technical', label: 'Tech & Engineering' },
                { id: 'minimal', label: 'Minimalist' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-ink text-white shadow-sm'
                      : 'bg-white text-slate hover:text-ink border border-hairline'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Template Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[640px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredTemplates.map((item) => {
                const isSelected = template === item.id;
                return (
                  <button
                    key={item.id}
                    aria-pressed={isSelected}
                    onClick={() => setTemplate(item.id)}
                    className={`rounded-3xl text-left p-3 border-2 transition-all cursor-pointer relative ${
                      isSelected
                        ? 'bg-white border-[#2563EB] shadow-lg ring-4 ring-[#2563EB]/10'
                        : 'border-transparent bg-white/80 hover:bg-white hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <TemplateMiniature template={item} employee={employee} company={company} />
                    <div className="flex items-start justify-between gap-3 px-2 pt-3 pb-1">
                      <div>
                        <strong className="block text-sm font-bold text-ink">{item.name}</strong>
                        <small className="block mt-0.5 text-xs text-slate leading-relaxed">
                          {item.tagline}
                        </small>
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xs shrink-0 shadow-sm">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Customization Actions Bar */}
            <div className="p-6 rounded-3xl bg-white border border-hairline shadow-2xs space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-ink">Personalise Details</h3>
                <span className="text-xs text-slate font-medium">Interactive Demo Mode</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  className="px-5 py-2.5 rounded-xl bg-ink hover:bg-charcoal text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                  onClick={() => setModal('card')}
                >
                  <Palette size={14} className="text-[#D6F279]" /> Edit Profile & Photo
                </button>
                <button
                  className="px-5 py-2.5 rounded-xl border border-hairline bg-surface-soft hover:bg-surface text-ink text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
                  onClick={() => setModal('signature')}
                >
                  Email Signature
                </button>
                <button
                  className="px-5 py-2.5 rounded-xl border border-hairline bg-surface-soft hover:bg-surface text-ink text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
                  onClick={() => setModal('banner')}
                >
                  Virtual Background
                </button>
              </div>
              <p className="text-xs text-slate leading-relaxed">
                Preview changes live in the device display. To save and share a live card link,{' '}
                <a href="/signup" className="text-brand-blue font-bold hover:underline">
                  create your free account
                </a>.
              </p>
            </div>
          </section>

          {/* Right Column: Live Luxury Device Preview */}
          <section
            aria-label="Live design preview"
            className="lg:col-span-5 min-w-0 lg:sticky lg:top-24 lg:self-start flex flex-col items-center"
          >
            <div className="mb-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-hairline text-xs font-bold text-slate shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Preview · {selectedTemplate?.name}</span>
            </div>

            {/* Luxury Smartphone Chassis */}
            <div className="w-full max-w-[390px] rounded-[46px] border-[7px] border-[#0F172A] bg-[#0F172A] shadow-2xl overflow-hidden relative">
              {/* Dynamic Island */}
              <div className="pt-2 px-6 flex justify-between items-center text-xs text-white z-20 bg-white">
                <span className="font-bold text-[10px] text-slate-800">9:41</span>
                <div className="w-20 h-4 bg-[#0F172A] rounded-full mx-auto" />
                <span className="font-mono text-[9px] text-slate-800">5G 100%</span>
              </div>

              {/* PublicCard Preview */}
              <div className="overflow-hidden bg-white max-h-[700px] overflow-y-auto custom-scrollbar">
                <PublicCard
                  slug={employee.slug}
                  isPreview
                  previewEmployee={employee}
                  previewCompany={company}
                />
              </div>

              {/* Home indicator */}
              <div className="py-2 bg-white flex justify-center">
                <div className="w-28 h-1 bg-slate-300 rounded-full" />
              </div>
            </div>
          </section>
        </div>
      </main>

      <MarketingFooter />

      {modal === 'card' && (
        <BusinessCardEditorModal
          isOpen
          onClose={() => setModal('')}
          onSave={save}
          employee={employee}
          departments={[]}
          company={company}
        />
      )}
      {modal === 'signature' && (
        <SignatureBannerEditorModal
          isOpen
          onClose={() => setModal('')}
          employees={[employee]}
          company={company}
        />
      )}
      {modal === 'banner' && (
        <BannerEditorModal
          isOpen
          onClose={() => setModal('')}
          employees={[employee]}
          company={company}
        />
      )}
    </div>
  );
}
