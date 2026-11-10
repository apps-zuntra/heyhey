import { CONNECTION_CARD_TEMPLATES, OFFERED_CARD_TEMPLATE_IDS, TEMPLATES_CATALOG, type CardTemplateDefinition } from '../../../utils/card-templates';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import {
  X,
  Check,
  Smartphone,
  Eye,
  ArrowRight,
} from 'lucide-react';
import { CardTemplateId, Employee, CompanySettings, CardTheme } from '../../../types';
import { THEMES } from '../../../utils/themes';
import { PublicCard } from '../PublicCard';
import { ConnectionCardDesign } from '../templates/ConnectionCard';
import Button from '../../common/Button';
import './template-gallery.css';

const noAction = () => {};

export function TemplateMiniature({ template, employee, company }: { template: CardTemplateDefinition; employee: Employee; company: CompanySettings | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.65);
  const [visible, setVisible] = useState(false);
  const previewEmployee = useMemo(() => ({ ...employee, card_template: template.id, theme_preference: template.defaultTheme }), [employee, template]);
  const isConnectionCard = template.id !== 'scan_share' && CONNECTION_CARD_TEMPLATES.some(item => item.id === template.id);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const resize = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 390));
    resize.observe(element);
    const intersection = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); intersection.disconnect(); }
    }, { rootMargin: '300px' });
    intersection.observe(element);
    return () => { resize.disconnect(); intersection.disconnect(); };
  }, []);

  return <div ref={ref} className="template-miniature" aria-hidden="true" inert>
    <div className="template-miniature__render public-card-shell" style={{ transform: `scale(${scale})` }}>
      {visible && (isConnectionCard
        ? <ConnectionCardDesign employee={previewEmployee} company={company} theme={template.defaultTheme} isPreview saveContact={noAction} openExchangeModal={noAction} openQrModal={noAction} />
        : <PublicCard slug={employee.slug} isPreview previewEmployee={previewEmployee} previewCompany={company || undefined} />)}
    </div>
  </div>;
}

interface TemplateGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTemplate: CardTemplateId;
  onSelectTemplate: (templateId: CardTemplateId, defaultTheme?: CardTheme) => void;
  currentEmployee: Employee;
  company: CompanySettings | null;
  allowedTemplateIds?: CardTemplateId[];
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({
  isOpen,
  onClose,
  selectedTemplate,
  onSelectTemplate,
  currentEmployee,
  company,
  allowedTemplateIds,
}) => {
  const [filter, setFilter] = useState<'all' | 'new' | 'original' | 'professional' | 'sales' | 'creative' | 'events' | 'local'>('all');
  const [previewTemplate, setPreviewTemplate] = useState<CardTemplateId>(selectedTemplate);
  const [previewWidth, setPreviewWidth] = useState<'360px' | '390px' | '430px'>('390px');
  const [previewTheme, setPreviewTheme] = useState<CardTheme>(currentEmployee.theme_preference || 'ivory');
  const [showSimulator, setShowSimulator] = useState(false);
  const dialogRef = useDialogFocus(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    setPreviewTemplate(selectedTemplate);
    setPreviewTheme(currentEmployee.theme_preference || 'ivory');
    setFilter('all');
    setShowSimulator(false);
  }, [isOpen, selectedTemplate, currentEmployee.theme_preference]);

  if (!isOpen) return null;

  const availableTemplates = allowedTemplateIds?.length
    ? TEMPLATES_CATALOG.filter(template => allowedTemplateIds.includes(template.id))
    : TEMPLATES_CATALOG;
  const filteredTemplates = availableTemplates.filter((t) => {
    if (filter === 'all') return true;
    const isOfferedCard = OFFERED_CARD_TEMPLATE_IDS.some(id => id === t.id);
    if (filter === 'new') return isOfferedCard;
    if (filter === 'original') return !isOfferedCard;
    return t.category === filter;
  });

  const activeTemplateDef = availableTemplates.find((t) => t.id === previewTemplate) || availableTemplates[0];

  const handleApply = (tpl: CardTemplateDefinition, theme: CardTheme = tpl.id === selectedTemplate ? currentEmployee.theme_preference || tpl.defaultTheme : tpl.defaultTheme) => {
    onSelectTemplate(tpl.id, theme);
    onClose();
  };

  const simulatedEmployee: Employee = {
    ...currentEmployee,
    card_template: previewTemplate,
    theme_preference: previewTheme,
  };

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="template-gallery-title" tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-6xl h-[92vh] bg-white dark:bg-[#181715] border border-hairline dark:border-[#2E2B26] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-hairline dark:border-[#2E2B26] flex items-center justify-between flex-shrink-0 bg-surface dark:bg-ink">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue">
                Card collection
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                {availableTemplates.length} layouts
              </span>
            </div>
            <h2 id="template-gallery-title" className="font-sans text-xl sm:text-2xl font-normal text-ink dark:text-surface mt-0.5">
              Choose your card style
            </h2>
            <p className="text-xs text-steel hidden sm:block">
              Explore new designs or keep a favorite from the original collection.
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
        <div className="relative flex-1 flex overflow-hidden">
          {/* Left/Main Column: Category Filters & 3-Column Grid */}
          <div className="flex-1 flex flex-col overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-shrink-0">
              {[
                { id: 'all', label: 'All layouts' },
                { id: 'new', label: 'New collection' },
                { id: 'original', label: 'Original collection' },
                { id: 'professional', label: 'Professional' },
                { id: 'sales', label: 'Sales & Products' },
                { id: 'creative', label: 'Creative' },
                { id: 'events', label: 'Events & Passes' },
                { id: 'local', label: 'Local Business' },
              ].filter(tab => ['all', 'new', 'original'].includes(tab.id) || availableTemplates.some(template => template.category === tab.id)).map((tab) => (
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
            <div className={`grid grid-cols-1 gap-5 pb-8 ${showSimulator ? 'lg:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
              {filteredTemplates.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                const isPreviewing = previewTemplate === tpl.id;

                return (
                  <div
                    key={tpl.id}
                    className={`rounded-2xl border p-3 flex flex-col justify-between transition-all relative ${
                      isSelected
                        ? 'border-brand-blue bg-[#FDF8F5] dark:bg-[#241C18]'
                        : isPreviewing
                        ? 'border-ink dark:border-white bg-surface dark:bg-[#1E1C19]'
                        : 'border-hairline dark:border-[#2E2B26] bg-white dark:bg-[#1A1916] hover:border-steel'
                    }`}
                  >
                    <div>
                      <TemplateMiniature template={tpl} employee={currentEmployee} company={company} />
                      <div className="flex items-start justify-between mt-4 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-surface dark:bg-[#22201D] border border-black/5 dark:border-white/5 flex items-center justify-center text-lg font-bold">
                          <tpl.icon size={17} strokeWidth={1.8} aria-hidden="true" />
                        </div>

                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-brand-blue text-white shadow-2xs">
                            <Check size={11} />
                            Current layout
                          </span>
                        ) : isPreviewing ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-black/10 dark:bg-white/10 text-xs">
                            Previewing
                          </span>
                        ) : null}
                      </div>

                      <h3 className="font-sans text-lg font-medium text-ink dark:text-surface">
                        {tpl.name}
                        {OFFERED_CARD_TEMPLATE_IDS.some(id => id === tpl.id) && <span className="ml-2 text-[10px] font-medium text-brand-blue">New</span>}
                      </h3>
                      <p className="text-xs text-steel mt-1 leading-relaxed">
                        {tpl.tagline}
                      </p>

                      <div className="flex flex-wrap gap-1 mt-3.5">
                        {tpl.features.slice(0, 2).map((f, i) => (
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
                          setPreviewTheme(tpl.id === selectedTemplate ? currentEmployee.theme_preference || tpl.defaultTheme : tpl.defaultTheme);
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
                        style={{ backgroundColor: '#233953' }}
                      >
                        <span>{isSelected ? 'Keep layout' : 'Use layout'}</span>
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
            <div className="absolute inset-0 z-10 w-full lg:relative lg:inset-auto lg:z-auto lg:w-[480px] border-l border-hairline dark:border-[#2E2B26] bg-surface dark:bg-ink flex flex-col flex-shrink-0 animate-fade-in">
              {/* Simulator Controls Toolbar */}
              <div className="p-4 border-b border-hairline dark:border-[#2E2B26] space-y-3 bg-white dark:bg-[#181715]">
                <div className="flex items-center justify-between gap-3">
                  <Button variant="ghost" type="button" onClick={() => setShowSimulator(false)} aria-label="Back to templates"><X size={18} /></Button>
                  <div className="flex-1">
                    <span className="text-[10px] font-mono tracking-widest uppercase text-steel block">
                      Live Device Simulator
                    </span>
                    <h4 className="font-sans text-base font-normal text-ink dark:text-surface">
                      {activeTemplateDef.name}
                    </h4>
                  </div>

                  <Button variant="ghost"
                    type="button"
                    onClick={() => handleApply(activeTemplateDef, previewTheme)}
                    className="py-1.5 px-3 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-brand-blue shadow-xs hover:opacity-95"
                  >
                    Use this layout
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
                      aria-label={t.name}
                      aria-pressed={previewTheme === t.id}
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
