import type { CompanySettings, Employee, EventItem, EventRegistration } from '../types';

/**
 * Bundled demo content for the public marketing demos.
 * Lets /card/<demo> and /event/apex-2026 open even when the database is not
 * reachable or not configured, so a visitor never lands on an error screen.
 * Nothing here is ever written to the database.
 */
const NOW = '2026-01-01T00:00:00.000Z';

const base = {
  organization_id: 'demo', department_id: '', phone: '', whatsapp_number: '', linkedin_url: '', website_url: '',
  is_active: true, created_at: NOW, updated_at: NOW,
} as const;

const DEMO_EMPLOYEES: Record<string, Employee> = {
  'demo-executive': {
    ...base, id: 'demo-executive', employee_id: 'DEMO-001', card_type: 'business', slug: 'demo-executive',
    full_name: 'Arjun Mehta', job_title: 'Product Designer', company_name: 'FORM & FIELD',
    bio: 'I design thoughtful digital products that make complex ideas feel simple, useful, and human.',
    email: 'arjun@heyheyy.co', phone: '+91 98765 43210', website_url: 'https://arjunmehta.design', linkedin_url: 'https://www.linkedin.com',
    location: 'Bengaluru, India', profile_photo_url: '/marketing/assets/arjun-mehta.jpg', cover_photo_url: '/marketing/assets/loft-bg.jpg',
    card_template: 'scan_share', theme_preference: 'ivory', channel_visibility: {},
    custom_links: [{ label: 'Book a design review', url: 'https://heyheyy.me' }],
  },
  'demo-showcase': {
    ...base, id: 'demo-villa', employee_id: 'DEMO-002', card_type: 'product_showcase', slug: 'demo-showcase',
    full_name: 'Villa Bellagio', job_title: 'Lakefront estate · Sample listing', company_name: 'Bellagio Estates',
    bio: 'A sample property listing card with price, highlights and a booking button.',
    email: 'demo@heyheyy.me', website_url: 'https://heyheyy.me', location: 'Lake Como, Italy',
    profile_photo_url: '/marketing/assets/marcus.jpg', cover_photo_url: '/marketing/assets/villa-illustration.svg', card_template: 'showcase', theme_preference: 'ivory',
    product_details: { item_name: 'Villa Bellagio', tagline: 'Six bedrooms on the water', price_label: '€4,500,000',
      highlights: ['Lake view', 'Private pool', 'Smart home', 'Boat dock'], cta_label: 'Book a private tour' },
  },
  'demo-creator': {
    ...base, id: 'demo-julian', employee_id: 'DEMO-003', card_type: 'creator', slug: 'demo-creator',
    full_name: 'Julian Reed', job_title: '3D artist & designer', company_name: 'Reed Studio',
    bio: 'A sample creator card: portfolio, featured project and social links in one tap.',
    email: 'demo@heyheyy.me', website_url: 'https://heyheyy.me', location: 'Berlin, Germany',
    profile_photo_url: '/marketing/assets/james.jpg', cover_photo_url: '/marketing/assets/creator-project.svg', card_template: 'creator', theme_preference: 'ivory',
    creator_details: { creator_badge: '3D artist & designer', featured_project_title: 'Spatial portfolio, 2026',
      featured_project_url: 'https://heyheyy.me', portfolio_url: 'https://heyheyy.me' },
  },
};

const DEMO_COMPANIES: Record<string, CompanySettings> = {
  'demo-executive': { id: 'demo', company_name: 'FORM & FIELD', logo_url: '', website: 'https://heyheyy.me', primary_color: '#5b6f98', secondary_color: '#38BDF8', default_bio: '', default_theme: 'ivory' },
  'demo-showcase': { id: 'demo', company_name: 'Bellagio Estates', logo_url: '', website: 'https://heyheyy.me', primary_color: '#ff7a3d', secondary_color: '#17170f', default_bio: '', default_theme: 'ivory' },
  'demo-creator': { id: 'demo', company_name: 'Reed Studio', logo_url: '', website: 'https://heyheyy.me', primary_color: '#4255ff', secondary_color: '#ff8fd0', default_bio: '', default_theme: 'ivory' },
};

export const DEMO_EVENT: EventItem = {
  id: 'demo-apex-2026', organization_id: 'demo', slug: 'apex-2026', name: 'Apex Summit 2026 (demo)',
  date: '2026-10-14T09:00:00.000Z', venue: 'Moscone Center, San Francisco',
  description: 'A sample event page. Register to see the QR admission pass your attendees would receive. Nothing is saved.',
  banner_url: '', expected_attendees: 500, created_at: NOW,
  ticket_types: [
    { id: 'general', name: 'General admission', price_label: 'Free', badge_color: '#4262ff' },
    { id: 'vip', name: 'VIP', price_label: '$199', badge_color: '#ffd02f' },
  ],
};

export function getDemoCard(slug: string) {
  const employee = DEMO_EMPLOYEES[slug];
  return employee ? { employee, company: DEMO_COMPANIES[slug] } : null;
}
export const isDemoEventSlug = (slug: string) => slug === DEMO_EVENT.slug;
export const isDemoEventId = (id: string) => id === DEMO_EVENT.id;

/** Pretend registration for the demo event: returns a pass but stores nothing. */
export function demoRegistration(data: Partial<EventRegistration>): EventRegistration {
  const code = `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return {
    id: `demo-${code}`, event_id: DEMO_EVENT.id, name: data.name?.trim() || 'Demo attendee',
    email: data.email?.trim() || 'demo@heyheyy.me', company: data.company || '',
    ticket_type: data.ticket_type || DEMO_EVENT.ticket_types[0].id, ticket_code: code,
    checked_in: false, created_at: new Date().toISOString(),
  };
}
