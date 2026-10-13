import { useState } from 'react';
import { BUSINESS_CARD_TEMPLATE_IDS, TEMPLATES_CATALOG } from '../../utils/card-templates';
import { Employee, CompanySettings, CardTemplateId } from '../../types';
import { PublicCard } from '../card/PublicCard';
import { TemplateMiniature } from '../card/gallery/TemplateGalleryModal';
import { BusinessCardEditorModal } from '../admin/creation/BusinessCardEditorModal';
import { BannerEditorModal } from '../admin/creation/BannerEditorModal';
import { SignatureBannerEditorModal } from '../admin/creation/SignatureBannerEditorModal';

const company: CompanySettings = {
  id: 'sample',
  company_name: 'FORM & FIELD',
  logo_url: '',
  website: '',
  primary_color: '#355c48',
  secondary_color: '#d8e3cf',
  default_bio: '',
};

const sample: Employee = {
  id: 'sample',
  employee_id: 'sample',
  full_name: 'Alex Morgan',
  slug: 'sample-alex-morgan',
  job_title: 'Design director & creative partner',
  department_id: '',
  bio: 'I help ambitious teams turn complex ideas into thoughtful brands and digital experiences. Always curious about what we could make together.',
  email: 'alex@example.com',
  phone: '',
  linkedin_url: '',
  website_url: '',
  whatsapp_number: '',
  profile_photo_url: '',
  location: 'London, United Kingdom',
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
  const [person, setPerson] = useState(sample);
  const [modal, setModal] = useState('');
  const employee: Employee = { ...person, card_template: template, card_type: 'business' };
  const selectedTemplate = templates.find((item) => item.id === template);

  const save = async (data: Partial<Employee>) => {
    setPerson((previous) => ({ ...previous, ...data }));
    if (data.card_template) setTemplate(data.card_template);
    setModal('');
  };

  return (
    <main className="min-h-screen bg-[#f4f3ee] text-[#192d24]">
      <nav className="px-6 sm:px-12 py-5 border-b border-black/10 flex justify-between items-center">
        <a href="/" className="text-2xl font-bold tracking-tighter">zuntra↗</a>
        <a href="/signup" className="btn btn-primary">Create your own</a>
      </nav>

      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 p-6 sm:p-12">
        <section>
          <p className="text-xs uppercase tracking-[.2em] mb-5">The identity studio</p>
          <h1 className="text-5xl sm:text-6xl tracking-tighter leading-[1.04] mb-5">
            A better way<br />to be remembered.
          </h1>
          <p className="text-base leading-relaxed text-[#657167] max-w-md mb-7">
            Choose a complete digital-card layout, then make it yours with your identity,
            brand color, cover image, and live contact actions.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8 max-h-[720px] overflow-y-auto pr-2">
            {templates.map((item) => {
              const isSelected = template === item.id;
              return (
                <button
                  key={item.id}
                  aria-pressed={isSelected}
                  onClick={() => setTemplate(item.id)}
                  className={`rounded-[22px] text-left p-2 border-2 transition-colors ${
                    isSelected
                      ? 'bg-white border-[#192d24]'
                      : 'border-transparent bg-white/60 hover:border-black/25'
                  }`}
                >
                  <TemplateMiniature template={item} employee={employee} company={company} />
                  <span className="flex items-start justify-between gap-3 px-2 pt-3 pb-2">
                    <span>
                      <strong className="block text-base font-medium">{item.name}</strong>
                      <small className="block mt-1 text-[11px] leading-relaxed text-[#657167]">
                        {item.tagline}
                      </small>
                    </span>
                    {isSelected && (
                      <span
                        className="mt-1 h-2.5 w-2.5 rounded-full bg-[#192d24] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-black/15 pt-6">
            <h2 className="text-xl mb-3">Make it yours</h2>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary" onClick={() => setModal('card')}>Edit card</button>
              <button className="btn btn-secondary" onClick={() => setModal('signature')}>Email signature</button>
              <button className="btn btn-secondary" onClick={() => setModal('banner')}>Brand backgrounds</button>
            </div>
            <p className="text-xs leading-relaxed text-[#657167] mt-5">
              Sample preview. Edits stay in this page until you leave; no account or live records are changed.
              To publish a working card link, create a card in your workspace.
            </p>
          </div>
        </section>

        <section aria-label="Live design preview" className="min-w-0 lg:sticky lg:top-8 lg:self-start">
          <p className="text-xs text-center mb-4 tracking-widest uppercase">
            Live preview · {selectedTemplate?.name}
          </p>
          <div className="max-w-[420px] mx-auto rounded-[30px] shadow-2xl overflow-hidden border border-black/10">
            <PublicCard
              slug={employee.slug}
              isPreview
              previewEmployee={employee}
              previewCompany={company}
            />
          </div>
        </section>
      </div>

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
    </main>
  );
}
