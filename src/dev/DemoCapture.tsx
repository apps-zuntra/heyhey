import React from 'react';
import { PublicCard } from '../components/card/PublicCard';
import { INITIAL_COMPANY_SETTINGS } from '../lib/store-core';
import { sceneSvg, brandPalette } from '../utils/banner-scenes';
import { LeadsView } from '../components/admin/LeadsView';
import { EventsView } from '../components/events/EventsView';
import { AnalyticsView } from '../components/admin/AnalyticsView';
import { INITIAL_ANALYTICS } from '../lib/store-core';
import type { AnalyticsSummary, CardTheme, Employee, EventItem, EventRegistration, LeadContact } from '../types';

// Development only: renders a REAL card template with illustrative sample data so marketing demo images are made from the
// actual product. Usage: /__demo-capture?t=scan_share&theme=ivory&brand=%23355c48
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const avatar = (skin: string, hair: string, shirt: string, bg: [string, string]) => svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>` +
  `<rect width="400" height="400" fill="url(#g)"/><ellipse cx="200" cy="395" rx="150" ry="115" fill="${shirt}"/><rect x="172" y="250" width="56" height="60" rx="22" fill="${skin}"/>` +
  `<ellipse cx="200" cy="190" rx="78" ry="92" fill="${skin}"/><path d="M118 180c-4-70 40-104 86-104 52 0 84 40 76 104-14-32-36-50-80-50s-66 18-82 50z" fill="${hair}"/>` +
  `<circle cx="172" cy="196" r="6" fill="#2a2a2a"/><circle cx="228" cy="196" r="6" fill="#2a2a2a"/><path d="M176 232q24 22 48 0" stroke="#7a3b2e" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`);

const wordmark = (name: string, color: string) => svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="90" viewBox="0 0 400 90"><rect x="6" y="14" width="62" height="62" rx="16" fill="${color}"/><path d="M24 58V32l20 18V32" stroke="#fff" stroke-width="7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` +
  `<text x="84" y="58" font-family="Arial,Helvetica,sans-serif" font-size="34" font-weight="800" fill="${color}" letter-spacing="1">${name}</text></svg>`);

const day = (offset: number) => new Date(Date.UTC(2026, 10, 3 - offset, 10, 0)).toISOString();
const people: [string, string, string, LeadContact['status'], string[], string][] = [
  ['Priya Nair', 'Acme Robotics', 'qualified', ['Hot lead'], 'Wants a team demo next week.'],
  ['Marcus Weber', 'Weber & Sons', 'new', ['Partner'], 'Met at the keynote, asked about NFC cards.'],
  ['Sofia Alvarez', 'Lumen Studio', 'contacted', ['Design'], 'Sent the pricing deck on Friday.'],
  ['Daniel Okafor', 'Northbridge Capital', 'new', [], 'Interested in event badges for 400 guests.'],
  ['Hannah Lee', 'Orbit Labs', 'won', ['Customer'], 'Signed the team plan.'],
  ['Tomás Ribeiro', 'Cobalt Logistics', 'contacted', ['Follow up'], 'Call booked for Thursday.'],
  ['Aisha Khan', 'Greenfield Health', 'qualified', ['Hot lead'], 'Needs 25 staff cards before March.'],
  ['Lucas Meyer', 'Meyer Design', 'new', [], 'Freelancer, wants the portfolio card.'],
].map(([name, company, status, tags, note]) => [name, company, '', status, tags, note] as [string, string, string, LeadContact['status'], string[], string]);
const demoLeads: LeadContact[] = people.map(([name, company, , status, tags, note], i) => ({
  id: `d${i}`, employee_id: 'demo', employee_name: i % 3 === 0 ? 'Jordan Blake' : 'Alex Morgan', name, email: `${name.split(' ')[0].toLowerCase()}@${company.split(' ')[0].toLowerCase()}.example`,
  phone: '', company, note, status, tags, campaign_id: 'k1', custom_answers: i % 2 ? { Budget: '10-50k' } : { Budget: '50k+' }, created_at: day(i),
}));
const demoCampaign = { id: 'k1', name: 'Web Summit 2026', description: '', starts_at: null, ends_at: null, is_active: true, form: { gate: false, fields: [] }, hidden_fields: {}, archived_at: null, created_at: '2026-01-01', lead_count: demoLeads.length };
const demoEmployees = [{ id: 'demo', full_name: 'Alex Morgan', job_title: 'Design Director', slug: 'demo' }, { id: 'jb', full_name: 'Jordan Blake', job_title: 'Sales Lead', slug: 'jb' }] as unknown as Employee[];
const demoEvent: EventItem = { id: 'ev1', organization_id: 'o', name: 'Web Summit 2026', slug: 'web-summit', date: '2026-11-04', venue: 'Altice Arena, Lisbon', description: 'Three days of conversations that turn into customers.', banner_url: '', expected_attendees: 320, ticket_types: [{ id: 'general', name: 'General', price: 0 }, { id: 'vip', name: 'VIP', price: 0 }] } as unknown as EventItem;
const demoRegs: EventRegistration[] = Array.from({ length: 214 }, (_, i) => ({ id: `r${i}`, event_id: 'ev1', name: `Guest ${i}`, email: `g${i}@x.example`, ticket_type: i % 9 === 0 ? 'vip' : 'general', ticket_code: `C${i}`, checked_in: i < 168, created_at: day(i % 9) }));
const demoAnalytics: AnalyticsSummary = {
  ...INITIAL_ANALYTICS, totalViews: 4286, uniqueVisitors: 2912, totalQrScans: 1137, totalContactSaves: 642, totalContactExchanges: 318, totalShares: 509, totalLinkClicks: 1204,
  eventsByType: { ...INITIAL_ANALYTICS.eventsByType, view: 4286, qr_scan: 1137, save_contact: 642, exchange_contact: 318, share: 509, email_click: 244, phone_click: 187, linkedin_click: 402, website_click: 371 },
  sourceBreakdown: { qr_code: 1137, direct_link: 1480, nfc_tap: 689, email_signature: 612, social: 368 }, deviceBreakdown: { mobile: 3321, desktop: 842, tablet: 123 },
  eventsByDate: Array.from({ length: 14 }, (_, i) => ({ date: new Date(Date.UTC(2026, 9, 21 + i)).toISOString().slice(0, 10), views: 160 + ((i * 53) % 140) + i * 9, interactions: 40 + ((i * 37) % 70) + i * 4 })),
};
const noop = async () => undefined;

const DemoCapture: React.FC = () => {
  const q = new URLSearchParams(window.location.search);
  const view = q.get('view');
  if (view) {
    const company = { ...INITIAL_COMPANY_SETTINGS, company_name: 'Northwind', primary_color: '#355c48' };
    return <div id="demo-view" style={{ width: Number(q.get('w')) || 1200, padding: 36, background: '#fafafc' }}>
      {view === 'leads' && <LeadsView employees={demoEmployees} leads={demoLeads} campaigns={[demoCampaign]} onAssignCampaign={noop as never} />}
      {view === 'events' && <EventsView company={company} events={[demoEvent]} registrations={demoRegs} onOpenCreateModal={() => undefined} onSelectEvent={() => undefined} />}
      {view === 'analytics' && <AnalyticsView employees={demoEmployees} loadAnalytics={async () => demoAnalytics} />}
    </div>;
  }
  const template = q.get('t') || 'scan_share';
  const theme = (q.get('theme') || 'ivory') as Employee['theme_preference'];
  const brand = /^#[0-9a-f]{6}$/i.test(q.get('brand') || '') ? (q.get('brand') as string) : '#355c48';
  const who = q.get('who') === 'priya' ? 'priya' : 'alex';
  const [bg, secondary, accent] = brandPalette(brand);
  const cover = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520">${sceneSvg('mesh', 900, 520, [bg, secondary, accent])}</svg>`);
  const person = who === 'priya'
    ? { name: 'Priya Nair', title: 'Head of Partnerships', photo: avatar('#8d5a44', '#1b1210', '#4262ff', ['#ffd8f4', '#ff9999']) }
    : { name: 'Alex Morgan', title: 'Design Director', photo: avatar('#e0ac8b', '#3a2a22', '#14251c', ['#d6f279', '#9fd0a0']) };
  const company = { ...INITIAL_COMPANY_SETTINGS, company_name: 'Northwind', logo_url: wordmark('NORTHWIND', brand), website: 'https://northwind.example', primary_color: brand, secondary_color: secondary, default_theme: theme as CardTheme };
  const employee = {
    id: 'demo', employee_id: 'D001', full_name: person.name, slug: 'demo', profile_photo_url: person.photo, cover_photo_url: cover,
    job_title: person.title, department_id: '', bio: 'I help teams turn good introductions into lasting relationships.',
    email: `${person.name.split(' ')[0].toLowerCase()}@northwind.example`, phone: '+1 555 0142', linkedin_url: 'https://linkedin.com/in/example', website_url: 'https://northwind.example',
    whatsapp_number: '', location: 'London, UK', card_template: template, theme_preference: theme, accent_color: accent, is_active: true,
    created_at: '2026-09-01', updated_at: '2026-09-01', channel_visibility: {},
  } as unknown as Employee;
  return <div id="demo-card" style={{ width: Number(q.get('w')) || 390, height: Number(q.get('h')) || 780, overflow: 'hidden', margin: '0 auto', background: '#fff' }}>
    <PublicCard slug="demo" isPreview previewEmployee={employee} previewCompany={company} />
  </div>;
};
export default DemoCapture;
