import { TEMPLATES_CATALOG, type CardTemplateDefinition } from '../../../utils/card-templates';
import React, { useEffect, useState } from 'react';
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
import Button from '../../common/Button';
import './template-gallery.css';

const TEMPLATE_PALETTES: Partial<Record<CardTemplateId, { paper: string; ink: string; accent: string; soft: string }>> = {
  portrait: { paper: '#f7f2e8', ink: '#22352c', accent: '#6c8267', soft: '#dbe3d5' },
  linen: { paper: '#f8f3e9', ink: '#433b32', accent: '#9b8b72', soft: '#e7dfce' },
  folio: { paper: '#f3f5f2', ink: '#17251f', accent: '#315447', soft: '#d9e2dc' },
  signal: { paper: '#f2f146', ink: '#161817', accent: '#1f2925', soft: '#ffffff' },
  botanical: { paper: '#f1f5eb', ink: '#294438', accent: '#63806d', soft: '#d7e5d4' },
  compact: { paper: '#f6f7f4', ink: '#23372e', accent: '#597263', soft: '#dde5df' },
  monochrome: { paper: '#f0f0ec', ink: '#151716', accent: '#292d2b', soft: '#d6d9d6' },
  atelier: { paper: '#faf3eb', ink: '#3e2e27', accent: '#8a5b46', soft: '#ead8c7' },
  ledger: { paper: '#f5f2e9', ink: '#26372e', accent: '#657a69', soft: '#dfe4d9' },
  blueprint: { paper: '#edf3f4', ink: '#203b47', accent: '#315865', soft: '#d5e2e5' },
  terracotta: { paper: '#fbf3e9', ink: '#492f27', accent: '#95583f', soft: '#ead5c5' },
  coastal: { paper: '#eff6f3', ink: '#21423c', accent: '#416b61', soft: '#d6e8e1' },
  noir: { paper: '#191b1a', ink: '#f2eee4', accent: '#c3a66e', soft: '#343936' },
  glass: { paper: '#edf3f4', ink: '#243840', accent: '#5a7a82', soft: '#d4e2e5' },
  minimal: { paper: '#fffefb', ink: '#192d24', accent: '#4f6d5d', soft: '#dfe8e1' },
  banner: { paper: '#f5f7f3', ink: '#1c3027', accent: '#647e70', soft: '#dce6df' },
  executive: { paper: '#f4f0e8', ink: '#28362f', accent: '#7b6957', soft: '#e2dbcf' },
  consultant: { paper: '#f5f7f2', ink: '#20382d', accent: '#4d745f', soft: '#dbe7de' },
  agency: { paper: '#eff3f7', ink: '#233243', accent: '#365575', soft: '#d8e2eb' },
};

export function TemplateMiniature({ template, employee, company }: { template: CardTemplateDefinition; employee: Employee; company: CompanySettings | null }) {
  const palette = TEMPLATE_PALETTES[template.id] || { paper: '#f5f5f2', ink: '#22342c', accent: '#557064', soft: '#dde5df' };
  const initials = (employee.full_name || 'ZM').split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const companyName = company?.company_name || employee.company_name || 'HeyHeyy studio';
  return (
    <div
      className={`template-miniature template-miniature--${template.id}`}
      style={{
        '--mini-paper': palette.paper,
        '--mini-ink': palette.ink,
        '--mini-accent': palette.accent,
        '--mini-soft': palette.soft,
      } as React.CSSProperties}
      aria-hidden="true"
    >
      <div className="template-miniature__cover">
        <span className="template-miniature__brand"><i />{companyName}</span>
        <span className="template-miniature__pattern" />
      </div>
      <div className="template-miniature__body">
        <div className="template-miniature__avatar">
          {employee.profile_photo_url ? <img src={employee.profile_photo_url} alt="" /> : <span>{initials}</span>}
        </div>
        <div className="template-miniature__identity">
          <strong>{employee.full_name || 'Your name'}</strong>
          <span>{employee.job_title || 'Your role and company'}</span>
        </div>
        <div className="template-miniature__actions"><span>Save contact</span><span>Exchange</span></div>
        <div className="template-miniature__lines"><span /><span /><span /></div>
      </div>
    </div>
  );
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
  const [filter, setFilter] = useState<'all' | 'professional' | 'sales' | 'creative' | 'events' | 'local'>('all');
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
  }, [isOpen, selectedTemplate, currentEmployee.theme_preference]);

  if (!isOpen) return null;

  const availableTemplates = allowedTemplateIds?.length
    ? TEMPLATES_CATALOG.filter(template => allowedTemplateIds.includes(template.id))
    : TEMPLATES_CATALOG;
  const filteredTemplates = availableTemplates.filter((t) => {
    if (filter === 'all') return true;
    return t.category === filter;
  });

  const activeTemplateDef = availableTemplates.find((t) => t.id === previewTemplate) || availableTemplates[0];

  const handleApply = (tpl: CardTemplateDefinition, theme: CardTheme = tpl.defaultTheme) => {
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
                HeyHeyy Template Studio
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                {availableTemplates.length} layouts
              </span>
            </div>
            <h2 id="template-gallery-title" className="font-sans text-xl sm:text-2xl font-normal text-ink dark:text-surface mt-0.5">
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
        <div className="relative flex-1 flex overflow-hidden">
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
              ].filter(tab => tab.id === 'all' || availableTemplates.some(template => template.category === tab.id)).map((tab) => (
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
            <div className="absolute inset-0 z-10 w-full sm:relative sm:inset-auto sm:z-auto sm:w-[480px] border-l border-hairline dark:border-[#2E2B26] bg-surface dark:bg-ink flex flex-col flex-shrink-0 animate-fade-in">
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
