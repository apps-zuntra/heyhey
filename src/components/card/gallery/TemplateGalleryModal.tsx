import { NEW_CARD_TEMPLATES } from '../../../utils/card-templates';
import React, { useState } from 'react';
import {
  X,
  Check,
  Smartphone,
  Eye,
  ArrowRight,
  CircleDot,
  RectangleHorizontal,
  Building2,
  PenTool,
  Sparkles,
  Lightbulb,
  Ticket,
  MapPin,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { CardTemplateId, Employee, CompanySettings, CardTheme } from '../../../types';
import { THEMES } from '../../../utils/themes';
import { PublicCard } from '../PublicCard';
import Button from '../../common/Button';

interface TemplateDef {
  id: CardTemplateId;
  name: string;
  category: 'professional' | 'sales' | 'creative' | 'events' | 'local';
  tagline: string;
  defaultTheme: CardTheme;
  features: string[];
  icon: LucideIcon;
}

export const TEMPLATES_CATALOG: TemplateDef[] = [
  ...NEW_CARD_TEMPLATES,
  {
    id: 'minimal',
    name: 'Aurora Classic',
    category: 'professional',
    tagline: 'Preserved Flagship — Centered portrait, glowing aurora, and quick action dock.',
    defaultTheme: 'ivory',
    features: ['Centered Avatar', 'Soft Ambient Glow', 'Side-by-side CTA Pills', 'Prominent QR Code'],
    icon: CircleDot,
  },
  {
    id: 'banner',
    name: 'Signature Banner',
    category: 'professional',
    tagline: 'Brand cover photograph with overlapping portrait and clean contact rows.',
    defaultTheme: 'frost',
    features: ['176px Cover Banner', 'Overlapping Avatar', 'Contact Detail Rows', 'Company Logo Slot'],
    icon: RectangleHorizontal,
  },
  {
    id: 'showcase',
    name: 'Offering Showcase',
    category: 'sales',
    tagline: 'Property, product, and sales portfolio with detail sheet & enquiry dock.',
    defaultTheme: 'emerald',
    features: ['4:3 Offering Cards', 'Price Highlights', 'Interactive Detail Sheet', 'Direct Enquiry CTA'],
    icon: Building2,
  },
  {
    id: 'executive',
    name: 'Executive & Partner',
    category: 'professional',
    tagline: 'Understated editorial typography, 3:2 portrait, and strategic appointment CTA.',
    defaultTheme: 'obsidian',
    features: ['Editorial Serif', '3:2 Rectangular Portrait', 'Practice Area List', 'Consultation Link'],
    icon: PenTool,
  },
  {
    id: 'creator',
    name: 'Creator Portfolio',
    category: 'creative',
    tagline: 'Bold opening statement, project preview tiles, and collaboration links.',
    defaultTheme: 'indigo',
    features: ['Statement Hook', 'Selected Project Tiles', 'GitHub & Portfolio', 'Collaborate CTA'],
    icon: Sparkles,
  },
  {
    id: 'consultant',
    name: 'Consultant & Coach',
    category: 'professional',
    tagline: 'Value proposition headline, service rows with rates, and client testimonial.',
    defaultTheme: 'emerald',
    features: ['Value Heading', 'Service Retainer Rows', 'Testimonial Quote', 'FAQ Accordion'],
    icon: Lightbulb,
  },
  {
    id: 'event_pass',
    name: 'Event Pass & Badge',
    category: 'events',
    tagline: 'Conference badge lanyard slot, speaker/attendee chip, and gate check-in QR.',
    defaultTheme: 'sunset',
    features: ['Lanyard Badge Header', 'Role Pill (Speaker/VIP)', 'Gate Scan QR', 'Venue & Schedule'],
    icon: Ticket,
  },
  {
    id: 'local_business',
    name: 'Local Business & Store',
    category: 'local',
    tagline: '16:9 storefront cover, address map directions, and weekly business hours.',
    defaultTheme: 'sunset',
    features: ['Storefront Cover', '1-Tap Directions & Call', 'Weekly Hours Schedule', 'Local Menu'],
    icon: MapPin,
  },
  {
    id: 'agency',
    name: 'Agency & Studio',
    category: 'sales',
    tagline: 'Studio wordmark, 2-column capabilities grid, and featured engagement case study.',
    defaultTheme: 'frost',
    features: ['Agency Statement', 'Team Representative', 'Capability Grid', 'Case Study Showcase'],
    icon: Zap,
  },
];

interface TemplateGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTemplate: CardTemplateId;
  onSelectTemplate: (templateId: CardTemplateId, defaultTheme?: CardTheme) => void;
  currentEmployee: Employee;
  company: CompanySettings | null;
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({
  isOpen,
  onClose,
  selectedTemplate,
  onSelectTemplate,
  currentEmployee,
  company,
}) => {
  const [filter, setFilter] = useState<'all' | 'professional' | 'sales' | 'creative' | 'events' | 'local'>('all');
  const [previewTemplate, setPreviewTemplate] = useState<CardTemplateId>(selectedTemplate);
  const [previewWidth, setPreviewWidth] = useState<'360px' | '390px' | '430px'>('390px');
  const [previewTheme, setPreviewTheme] = useState<CardTheme>(currentEmployee.theme_preference || 'ivory');
  const [showSimulator, setShowSimulator] = useState(false);

  if (!isOpen) return null;

  const filteredTemplates = TEMPLATES_CATALOG.filter((t) => {
    if (filter === 'all') return true;
    return t.category === filter;
  });

  const activeTemplateDef = TEMPLATES_CATALOG.find((t) => t.id === previewTemplate) || TEMPLATES_CATALOG[0];

  const handleApply = (tpl: TemplateDef) => {
    onSelectTemplate(tpl.id, tpl.defaultTheme);
    onClose();
  };

  const simulatedEmployee: Employee = {
    ...currentEmployee,
    card_template: previewTemplate,
    theme_preference: previewTheme,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-6xl h-[92vh] bg-white dark:bg-[#181715] border border-hairline dark:border-[#2E2B26] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-hairline dark:border-[#2E2B26] flex items-center justify-between flex-shrink-0 bg-surface dark:bg-ink">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue">
                Zuntra Template Studio
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                {TEMPLATES_CATALOG.length} layouts
              </span>
            </div>
            <h2 className="font-sans text-xl sm:text-2xl font-normal text-ink dark:text-surface mt-0.5">
              Choose your card style
            </h2>
            <p className="text-xs text-steel hidden sm:block">
              Pick a layout. Make it yours with your content, widgets, and brand colors.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost"
              type="button"
              onClick={() => setShowSimulator(!showSimulator)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-all ${
                showSimulator
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white dark:bg-[#22201D] text-ink dark:text-white border-hairline dark:border-[#33302A]'
              }`}
            >
              <Smartphone size={14} />
              <span className="hidden sm:inline">{showSimulator ? 'Close Live Simulator' : 'Open Live Simulator'}</span>
              <span className="sm:hidden">Simulator</span>
            </Button>

            <Button variant="ghost"
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center text-steel hover:text-black dark:hover:text-white transition-colors"
              aria-label="Close"
            >
              <X size={17} />
            </Button>
          </div>
        </div>

        {/* Content Body: Gallery Grid + Optional Live Simulator Split View */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left/Main Column: Category Filters & 3-Column Grid */}
          <div className="flex-1 flex flex-col overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-shrink-0">
              {[
                { id: 'all', label: 'All Layouts' },
                { id: 'professional', label: 'Professional' },
                { id: 'sales', label: 'Sales & Products' },
                { id: 'creative', label: 'Creative' },
                { id: 'events', label: 'Events & Passes' },
                { id: 'local', label: 'Local Business' },
              ].map((tab) => (
                <Button variant="ghost"
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as typeof filter)}
                  className={`px-3 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-all ${
                    filter === tab.id
                      ? 'bg-ink text-white dark:bg-white dark:text-ink shadow-xs'
                      : 'bg-surface dark:bg-[#22201D] text-steel hover:text-black dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </Button>
              ))}
            </div>

            {/* Template Tiles Grid (3 Columns on Desktop, Spec §15) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-8">
              {filteredTemplates.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                const isPreviewing = previewTemplate === tpl.id;

                return (
                  <div
                    key={tpl.id}
                    className={`rounded-2xl border-2 p-5 flex flex-col justify-between transition-all relative ${
                      isSelected
                        ? 'border-brand-blue bg-[#FDF8F5] dark:bg-[#241C18]'
                        : isPreviewing
                        ? 'border-ink dark:border-white bg-surface dark:bg-[#1E1C19]'
                        : 'border-hairline dark:border-[#2E2B26] bg-white dark:bg-[#1A1916] hover:border-steel'
                    }`}
                  >
                    <div>
                      {/* Top icon and selected badge */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-surface dark:bg-[#22201D] border border-black/5 dark:border-white/5 flex items-center justify-center text-lg font-bold">
                          <tpl.icon size={18} strokeWidth={1.8} aria-hidden="true" />
                        </div>

                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-brand-blue text-white shadow-2xs">
                            <Check size={11} />
                            Active Layout
                          </span>
                        ) : isPreviewing ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-black/10 dark:bg-white/10 text-xs">
                            Previewing
                          </span>
                        ) : null}
                      </div>

                      <h3 className="font-sans text-lg font-medium text-ink dark:text-surface">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-steel mt-1 leading-relaxed">
                        {tpl.tagline}
                      </p>

                      {/* Feature chips */}
                      <div className="flex flex-wrap gap-1 mt-3.5">
                        {tpl.features.map((f, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md text-[10px] font-mono border border-black/5 dark:border-white/5 bg-black/[0.03] dark:bg-white/[0.03] text-slate dark:text-[#A8A49C]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-5 mt-4 border-t border-black/5 dark:border-white/5 flex items-center gap-2">
                      <Button variant="ghost"
                        type="button"
                        onClick={() => {
                          setPreviewTemplate(tpl.id);
                          setShowSimulator(true);
                        }}
                        className="flex-1 py-2 px-3 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono text-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Eye size={13} />
                        <span>Preview</span>
                      </Button>

                      <Button variant="ghost"
                        type="button"
                        onClick={() => handleApply(tpl)}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-medium uppercase tracking-wider text-white shadow-xs transition-all text-center flex items-center justify-center gap-1"
                        style={{ backgroundColor: isSelected ? '#141413' : '#CC785C' }}
                      >
                        <span>{isSelected ? 'Keep Active' : 'Use Style'}</span>
                        <ArrowRight size={12} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Live Viewport Simulator (Spec §15) */}
          {showSimulator && (
            <div className="w-full sm:w-[480px] border-l border-hairline dark:border-[#2E2B26] bg-surface dark:bg-ink flex flex-col flex-shrink-0 animate-fade-in">
              {/* Simulator Controls Toolbar */}
              <div className="p-4 border-b border-hairline dark:border-[#2E2B26] space-y-3 bg-white dark:bg-[#181715]">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono tracking-widest uppercase text-steel block">
                      Live Device Simulator
                    </span>
                    <h4 className="font-sans text-base font-normal text-ink dark:text-surface">
                      {activeTemplateDef.name}
                    </h4>
                  </div>

                  <Button variant="ghost"
                    type="button"
                    onClick={() => handleApply(activeTemplateDef)}
                    className="py-1.5 px-3 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-brand-blue shadow-xs hover:opacity-95"
                  >
                    Apply Template
                  </Button>
                </div>

                {/* Viewport Width Preset Buttons (Spec §15: 360 / 390 / 430px) */}
                <div className="flex items-center gap-1.5">
                  {(['360px', '390px', '430px'] as const).map((w) => (
                    <Button variant="ghost"
                      key={w}
                      type="button"
                      onClick={() => setPreviewWidth(w)}
                      className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-mono border transition-all ${
                        previewWidth === w
                          ? 'bg-ink text-white border-ink'
                          : 'bg-surface dark:bg-[#22201D] border-hairline dark:border-[#33302A] text-steel'
                      }`}
                    >
                      {w}
                    </Button>
                  ))}
                </div>

                {/* Theme Swatches */}
                <div className="flex items-center gap-1.5 pt-1">
                  {Object.values(THEMES).map((t) => (
                    <Button variant="ghost"
                      key={t.id}
                      type="button"
                      onClick={() => setPreviewTheme(t.id as CardTheme)}
                      title={t.name}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        previewTheme === t.id ? 'scale-125 border-brand-blue' : 'border-black/10'
                      }`}
                      style={{ backgroundColor: t.previewColor }}
                    />
                  ))}
                </div>
              </div>

              {/* Rendered Live Card Preview Container */}
              <div className="flex-1 overflow-y-auto p-4 flex justify-center items-start bg-[#EFECE6]/50 dark:bg-[#0E0D0C]">
                <div
                  className="transition-all duration-300 shadow-2xl rounded-[32px] overflow-hidden border border-black/10 bg-white"
                  style={{ width: previewWidth, maxWidth: '100%' }}
                >
                  <PublicCard
                    slug={simulatedEmployee.slug}
                    isPreview={true}
                    previewEmployee={simulatedEmployee}
                    previewCompany={company || undefined}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
