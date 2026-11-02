import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BUSINESS_CARD_TEMPLATE_IDS, TEMPLATES_CATALOG } from '../../utils/card-templates';
import { Employee, CompanySettings, CardTemplateId } from '../../types';
import { PublicCard } from '../card/PublicCard';
import { TemplateMiniature } from '../card/gallery/TemplateGalleryModal';
import { BusinessCardEditorModal } from '../admin/creation/BusinessCardEditorModal';
import { BannerEditorModal } from '../admin/creation/BannerEditorModal';
import { SignatureBannerEditorModal } from '../admin/creation/SignatureBannerEditorModal';
import { SiteHeader } from '../marketing/SiteHeader';
import { SiteFooter } from '../marketing/SiteFooter';
import { Palette, Check } from 'lucide-react';
import { StackedBadge } from '../../design-system';
import { usePageTitle } from '../../hooks/usePageTitle';
import IPhoneMockup from '../ui/iphone-mockup';
import { resolveTheme } from '../../utils/themes';
import './design-studio.css';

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
  full_name: 'Arjun Mehta',
  slug: 'sample-arjun-mehta',
  job_title: 'Product Designer',
  department_id: '',
  bio: 'I design thoughtful digital products that make complex ideas feel simple, useful, and human.',
  email: 'arjun@heyheyy.co',
  phone: '+91 98765 43210',
  linkedin_url: 'https://linkedin.com/in/arjunmehta',
  website_url: 'https://arjunmehta.design',
  whatsapp_number: '',
  profile_photo_url: '/marketing/assets/arjun-mehta.jpg',
  cover_photo_url: '/marketing/assets/loft-bg.jpg',
  location: 'Bengaluru, India',
  is_active: true,
  created_at: '',
  updated_at: '',
  card_template: 'minimal',
  card_type: 'business',
};

const templates = TEMPLATES_CATALOG.filter((template) =>
  BUSINESS_CARD_TEMPLATE_IDS.includes(template.id)
);

function FitDevicePreview({ children, watchKey }: { children: ReactNode; watchKey: string }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;
    let frame = 0;

    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollPane = content.querySelector<HTMLElement>('.public-card-shell > div > div');
        if (!scrollPane || viewport.clientHeight === 0) return;
        scrollPane.scrollTop = 0;
        const cardShell = scrollPane.parentElement;
        const fixedChromeHeight = cardShell
          ? Math.max(0, cardShell.clientHeight - scrollPane.clientHeight)
          : 0;
        const requiredHeight = Math.max(scrollPane.scrollHeight, scrollPane.clientHeight) + fixedChromeHeight;
        const requiredWidth = Math.max(scrollPane.scrollWidth, scrollPane.clientWidth);
        const ideal = Math.min(
          1,
          viewport.clientHeight / requiredHeight,
          viewport.clientWidth / requiredWidth,
        );
        const next = Math.max(0.62, ideal < 0.999 ? ideal * 0.995 : 1);
        setScale(previous => Math.abs(previous - next) > 0.004 ? next : previous);
      });
    };

    setScale(1);
    frame = requestAnimationFrame(() => requestAnimationFrame(measure));
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(content);
    const images = Array.from(content.querySelectorAll('img'));
    images.forEach(image => image.addEventListener('load', measure));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      images.forEach(image => image.removeEventListener('load', measure));
    };
  }, [watchKey]);

  return <div ref={viewportRef} className="studio-fit-preview">
    <div
      ref={contentRef}
      className="studio-fit-preview__content"
      style={{
        width: `${100 / scale}%`,
        height: `${100 / scale}%`,
        transform: `scale(${scale})`,
      }}
    >
      {children}
    </div>
  </div>;
}

export function DesignStudio() {
  usePageTitle('HeyHeyy Studio — Try card layouts');
  const initial = new URLSearchParams(window.location.search).get('template');
  const [template, setTemplate] = useState<CardTemplateId>(
    templates.find((item) => item.id === initial)?.id || 'connect'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [person, setPerson] = useState(sample);
  const [modal, setModal] = useState('');
  const selectedTemplate = templates.find((item) => item.id === template);
  const employee: Employee = { ...person, card_template: template, card_type: 'business', theme_preference: person.theme_preference || selectedTemplate?.defaultTheme };
  const isDarkPreview = resolveTheme(employee.theme_preference || 'ivory').isDark;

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
    <div className="marketing site min-h-screen bg-white text-ink flex flex-col font-sans">
      <SiteHeader />

      <main className="flex-1 bg-surface-soft border-b border-hairline py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 grid lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Template Catalog & Customization */}
          <section className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <StackedBadge color="#395afa" layerColor="#bedffe" className="mb-4">
                HeyHeyy Studio
              </StackedBadge>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-ink leading-tight">
                Craft an identity<br />that commands attention.
              </h1>
              <p className="text-base text-slate max-w-xl leading-relaxed">
                Find a card that feels like you. Explore the collection, add your details, and see your design take shape.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {[
                { id: 'all', label: 'All Templates' },
                { id: 'professional', label: 'Professional' },
                { id: 'creative', label: 'Creative' },
                { id: 'sales', label: 'Sales' },
                { id: 'local', label: 'Local business' },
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
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Choose ${item.name}`}
                    aria-pressed={isSelected}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setTemplate(item.id); }
                    }}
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
                  </div>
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

            <IPhoneMockup
              model="15-pro"
              color="space-black"
              scale={0.9}
              screenBg={isDarkPreview ? '#20252d' : '#ffffff'}
              homeIndicatorColor={isDarkPreview ? '#e2e8f0' : '#1c1e22'}
              innerShadow={false}
              className="studio-device"
            >
              <div className="studio-device-card">
                <FitDevicePreview watchKey={`${template}:${person.id}:${person.updated_at || ''}`}>
                  <PublicCard
                    key={template}
                    slug={employee.slug}
                    isPreview
                    previewEmployee={employee}
                    previewCompany={company}
                  />
                </FitDevicePreview>
              </div>
            </IPhoneMockup>
          </section>
        </div>
      </main>

      <SiteFooter />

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
