import React from 'react';
import { PublicCard } from '../components/card/PublicCard';
import { INITIAL_COMPANY_SETTINGS } from '../lib/store-core';
import { LeadsView } from '../components/admin/LeadsView';
import { EventsView } from '../components/events/EventsView';
import { AnalyticsView } from '../components/admin/AnalyticsView';
import { EmployeesView } from '../components/admin/EmployeesView';
import { EnterpriseGovernanceView } from '../components/admin/EnterpriseGovernanceView';
import { BusinessCardEditorModal } from '../components/admin/creation/BusinessCardEditorModal';
import { INITIAL_ANALYTICS } from '../lib/store-core';
import type { AnalyticsSummary, CardTheme, Department, Employee, EventItem, EventRegistration, LeadContact, WorkspaceMember } from '../types';

// Development only: renders a REAL card template with illustrative sample data so marketing demo images are made from the
// actual product. Usage: /__demo-capture?t=scan_share&theme=ivory&brand=%23355c48
const day = (offset: number) => new Date(Date.UTC(2026, 10, 3 - offset, 10, 0)).toISOString();
// The same sample people (and photos) the marketing visuals already use.
const people: [string, string, LeadContact['status'], string[], string][] = [
  ['Sarah Jenkins', 'Starlight Capital', 'contacted', ['Investor'], 'Met at the Web Summit booth, asked for the deck.'],
  ['David Chen', 'Nova Robotics', 'new', ['Hot lead'], 'Wants cards for the whole engineering team.'],
  ['Marcus Vance', 'Vector Labs', 'qualified', ['Partner'], 'Interested in event badges for 400 guests.'],
  ['Elena Rostova', 'Horizon Tech', 'contacted', ['Follow up'], 'Meeting booked for Thursday.'],
  ['James Sullivan', 'Apex Global', 'new', [], 'Scanned my card from the stage screen.'],
  ['Aisha Khan', 'Greenfield Health', 'qualified', ['Hot lead'], 'Needs 25 staff cards before March.'],
  ['Hannah Lee', 'Orbit Labs', 'won', ['Customer'], 'Signed the team plan.'],
  ['Lucas Meyer', 'Meyer Design', 'new', [], 'Freelancer, wants the portfolio card.'],
];
const demoLeads: LeadContact[] = people.map(([name, company, status, tags, note], i) => ({
  id: `d${i}`, employee_id: 'demo', employee_name: i % 3 === 0 && !name.startsWith('Elena') ? 'Elena Rostova' : 'Arjun Mehta', name, email: `${name.split(' ')[0].toLowerCase()}@${company.split(' ')[0].toLowerCase()}.com`,
  phone: '', company, note, status, tags, campaign_id: 'k1', custom_answers: i % 2 ? { Budget: '10-50k' } : { Budget: '50k+' }, created_at: day(i),
}));
const demoCampaign = { id: 'k1', name: 'Web Summit 2026', description: '', starts_at: null, ends_at: null, is_active: true, form: { gate: false, fields: [] }, hidden_fields: {}, archived_at: null, created_at: '2026-01-01', lead_count: demoLeads.length };
const demoEmployees = [{ id: 'demo', full_name: 'Arjun Mehta', job_title: 'Product Designer', slug: 'demo' }, { id: 'jb', full_name: 'Elena Rostova', job_title: 'VP Product', slug: 'jb' }] as unknown as Employee[];
const demoEvent: EventItem = { id: 'ev1', organization_id: 'o', name: 'Web Summit 2026', slug: 'web-summit', date: '2026-11-04', venue: 'Altice Arena, Lisbon', description: 'Three days of conversations that turn into customers.', banner_url: '', expected_attendees: 320, ticket_types: [{ id: 'general', name: 'General', price: 0 }, { id: 'vip', name: 'VIP', price: 0 }] } as unknown as EventItem;
const demoRegs: EventRegistration[] = Array.from({ length: 214 }, (_, i) => ({ id: `r${i}`, event_id: 'ev1', name: `Guest ${i}`, email: `g${i}@x.example`, ticket_type: i % 9 === 0 ? 'vip' : 'general', ticket_code: `C${i}`, checked_in: i < 168, created_at: day(i % 9) }));
const demoAnalytics: AnalyticsSummary = {
  ...INITIAL_ANALYTICS, totalViews: 4286, uniqueVisitors: 2912, totalQrScans: 1137, totalContactSaves: 642, totalContactExchanges: 318, totalShares: 509, totalLinkClicks: 1204,
  eventsByType: { ...INITIAL_ANALYTICS.eventsByType, view: 4286, qr_scan: 1137, save_contact: 642, exchange_contact: 318, share: 509, email_click: 244, phone_click: 187, linkedin_click: 402, website_click: 371 },
  sourceBreakdown: { qr_code: 1137, direct_link: 1480, email_signature: 612, social: 368 }, deviceBreakdown: { mobile: 3321, desktop: 842, tablet: 123 },
  eventsByDate: Array.from({ length: 14 }, (_, i) => ({ date: new Date(Date.UTC(2026, 9, 21 + i)).toISOString().slice(0, 10), views: 160 + ((i * 53) % 140) + i * 9, interactions: 40 + ((i * 37) % 70) + i * 4 })),
};

// A sample team for the cards list, team screen and card builder (same sample people and photos as the marketing visuals).
const team: [string, string, string, string, string, number][] = [
  ['Arjun Mehta', 'Product Designer', 'design', 'arjun-mehta', 'arjun@heyheyy.co', 1284],
  ['Elena Rostova', 'VP Product', 'product', 'elena', 'elena@horizontech.com', 962],
  ['David Chen', 'Account Executive', 'sales', 'david', 'david@formfield.co', 731],
  ['Sophie Laurent', 'Brand Lead', 'design', 'sophie', 'sophie@formfield.co', 548],
  ['Marcus Vance', 'Head of Partnerships', 'sales', 'marcus', 'marcus@formfield.co', 417],
  ['James Sullivan', 'Operations Manager', 'product', 'james', 'james@formfield.co', 233],
];
const demoDepartments: Department[] = [{ id: 'design', name: 'Design & Brand', created_at: '2026-01-01' }, { id: 'product', name: 'Product', created_at: '2026-01-01' }, { id: 'sales', name: 'Sales', created_at: '2026-01-01' }];
const teamEmployees: Employee[] = team.map(([name, title, dept, photo, email], i) => ({
  id: `t${i}`, employee_id: `FF${String(i + 1).padStart(3, '0')}`, full_name: name, slug: name.toLowerCase().replace(/\s+/g, '-'), profile_photo_url: `/marketing/assets/${photo}.jpg`,
  job_title: title, department_id: dept, department_name: demoDepartments.find(d => d.id === dept)?.name, cover_photo_url: '/marketing/assets/loft-bg.jpg', bio: '', email, phone: '', linkedin_url: '', website_url: '', whatsapp_number: '', location: '',
  card_template: ['scan_share', 'connect', 'aura', 'classic', 'poster', 'bento'][i], is_active: i !== 5, created_at: '2026-09-01', updated_at: '2026-09-01',
} as unknown as Employee));
const teamViews: Record<string, number> = Object.fromEntries(team.map(([, , , , , v], i) => [`t${i}`, v]));
const demoMembers: WorkspaceMember[] = [
  ['Arjun Mehta', 'arjun@heyheyy.co', 'owner', 'active'], ['Sophie Laurent', 'sophie@formfield.co', 'admin', 'active'], ['David Chen', 'david@formfield.co', 'member', 'active'],
  ['Marcus Vance', 'marcus@formfield.co', 'member', 'active'], ['Priya Nair', 'priya@formfield.co', 'member', 'pending'],
].map(([n, e, r, st], i) => ({ id: `m${i}`, workspace_id: 'w', user_email: e, user_name: n, role: r, invited_at: '2026-09-01', status: st } as unknown as WorkspaceMember));
const noop = async () => undefined;

const DemoCapture: React.FC = () => {
  const q = new URLSearchParams(window.location.search);
  const view = q.get('view');
  if (view) {
    const company = { ...INITIAL_COMPANY_SETTINGS, company_name: 'FORM & FIELD', primary_color: '#0F172A' };
    return <div id="demo-view" style={{ width: Number(q.get('w')) || 1200, padding: 36, background: '#fafafc' }}>
      {view === 'leads' && <LeadsView employees={demoEmployees} leads={demoLeads} campaigns={[demoCampaign]} onAssignCampaign={noop as never} />}
      {view === 'events' && <EventsView company={company} events={[demoEvent]} registrations={demoRegs} onOpenCreateModal={() => undefined} onSelectEvent={() => undefined} />}
      {view === 'cards' && <EmployeesView employees={teamEmployees} departments={demoDepartments} company={company} eventCounts={teamViews} onAddBusinessCard={() => undefined} onAddEventPass={() => undefined} onEditEmployee={() => undefined} onToggleStatus={noop} onDeleteEmployee={noop} />}
      {view === 'team' && <EnterpriseGovernanceView company={company} departments={demoDepartments} members={demoMembers} currentRole="owner" onInvite={async () => undefined as never} onChangeRole={async () => undefined as never} onRemove={noop as never} />}
      {view === 'analytics' && <AnalyticsView employees={demoEmployees} loadAnalytics={async () => demoAnalytics} />}
    </div>;
  }
  if (q.get('modal') === 'builder') {
    const co = { ...INITIAL_COMPANY_SETTINGS, company_name: 'FORM & FIELD', primary_color: '#0F172A' };
    return <BusinessCardEditorModal isOpen onClose={() => undefined} onSave={noop} employee={teamEmployees[0]} departments={demoDepartments} company={co} />;
  }
  const template = q.get('t') || 'scan_share';
  const theme = (q.get('theme') || 'ivory') as Employee['theme_preference'];
  const brand = /^#[0-9a-f]{6}$/i.test(q.get('brand') || '') ? (q.get('brand') as string) : '#0F172A';
  const accent = /^#[0-9a-f]{6}$/i.test(q.get('accent') || '') ? (q.get('accent') as string) : undefined;
  // Sample people from the repo's own marketing assets (real photos).
  const who = q.get('who') === 'elena' ? 'elena' : 'arjun';
  const person = who === 'elena'
    ? { name: 'Elena Rostova', title: 'VP Product', company: 'Horizon Tech', photo: '/marketing/assets/elena.jpg', email: 'elena@horizontech.com', phone: '+1 415 555 0182', location: 'San Francisco, CA', bio: 'I lead product for teams that ship fast and listen closely.' }
    : { name: 'Arjun Mehta', title: 'Product Designer', company: 'FORM & FIELD', photo: '/marketing/assets/arjun-mehta.jpg', email: 'arjun@heyheyy.co', phone: '+91 98765 43210', location: 'Bengaluru, India', bio: 'I design thoughtful digital products that make complex ideas feel simple, useful, and human.' };
  const company = { ...INITIAL_COMPANY_SETTINGS, company_name: person.company, logo_url: '', website: 'https://heyheyy.com', primary_color: brand, secondary_color: '#38BDF8', default_theme: theme as CardTheme };
  const employee = {
    id: 'demo', employee_id: 'D001', full_name: person.name, slug: 'demo', profile_photo_url: person.photo, cover_photo_url: '/marketing/assets/loft-bg.jpg',
    job_title: person.title, department_id: '', bio: person.bio, email: person.email, phone: person.phone,
    linkedin_url: 'https://linkedin.com/in/example', website_url: 'https://heyheyy.com', whatsapp_number: '', location: person.location,
    card_template: template, theme_preference: theme, ...(accent ? { accent_color: accent } : {}), is_active: true,
    created_at: '2026-09-01', updated_at: '2026-09-01', channel_visibility: {},
    custom_links: [{ label: 'Book a design review', url: 'https://heyheyy.com' }],
  } as unknown as Employee;
  return <div id="demo-card" style={{ width: Number(q.get('w')) || 390, height: Number(q.get('h')) || 780, overflow: 'hidden', margin: '0 auto', background: '#fff' }}>
    <PublicCard slug="demo" isPreview previewEmployee={employee} previewCompany={company} />
  </div>;
};
export default DemoCapture;
