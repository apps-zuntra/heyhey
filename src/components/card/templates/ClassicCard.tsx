import { CSSProperties, useState } from 'react';
import { ArrowDownToLine, CalendarDays, Globe, Link as LinkIcon, Mail, MessageCircle, Moon, Phone, Sun, Users, type LucideIcon } from 'lucide-react';
import { Employee, CompanySettings, CardEventType } from '../../../types';
import { CardShell } from '../CardShell';
import { dataStore } from '../../../lib/store';
import { safeWebUrl, safeMailtoUrl, safeTelUrl, safeWhatsappUrl, resolveCardCompanyName } from '../../../utils/presentation';
import { accentInk, accentOnSurface, normalizeAccent } from '../../../utils/accent';
import { cleanCustomLinks } from '../../../utils/custom-links';
import { CardBrandLogo } from './CardBrandLogo';
import { PullDownQr } from '../PullDownQr';
import './classic-card.css';

interface Props { employee: Employee; company: CompanySettings | null; theme: string; qrDataUrl: string; isPreview?: boolean }
type Row = { label: string; href: string; icon: LucideIcon; type: CardEventType };
const themeAccents: Record<string, string> = { ivory: '#2563eb', emerald: '#1f6b52', indigo: '#5148a8', sunset: '#c2410c', frost: '#2f6f93', obsidian: '#334155', dark: '#334155' };

/** A banner in your colour, a round headshot with your logo beside it, one Save Contact button and a stack of link cards. */
export function ClassicCard({ employee: e, company, theme, qrDataUrl, isPreview = false }: Props) {
  const [dark, setDark] = useState(false);
  const vis = e.channel_visibility || {};
  const brandColor = /^#[0-9a-f]{6}$/i.test(company?.primary_color || '') ? company!.primary_color : '';
  const accent = normalizeAccent(e.accent_color) || brandColor || themeAccents[theme] || themeAccents.ivory;
  const darkAccent = accentOnSurface(accent, '#111827');
  const brand = resolveCardCompanyName(e, company);
  const initials = (e.full_name ?? '').split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase();
  const log = (type: CardEventType) => { if (!isPreview) void dataStore.logEvent(e.id, type); };
  const rows: Row[] = [
    ...cleanCustomLinks(e.custom_links).map(l => ({ label: l.label, href: l.url, icon: LinkIcon, type: 'website_click' as CardEventType })),
    { label: e.phone, href: vis.phone !== false && company?.card_settings?.showDirectCall !== false ? safeTelUrl(e.phone) : '', icon: Phone, type: 'phone_click' as CardEventType },
    { label: e.email, href: vis.email !== false ? safeMailtoUrl(e.email) : '', icon: Mail, type: 'email_click' as CardEventType },
    { label: (e.website_url || '').replace(/^https?:\/\//, '').replace(/\/$/, ''), href: vis.website !== false ? safeWebUrl(e.website_url) : '', icon: Globe, type: 'website_click' as CardEventType },
    { label: 'LinkedIn', href: vis.linkedin !== false ? safeWebUrl(e.linkedin_url) : '', icon: LinkIcon, type: 'linkedin_click' as CardEventType },
    { label: 'Instagram', href: safeWebUrl(e.instagram_url), icon: LinkIcon, type: 'website_click' as CardEventType },
    { label: 'WhatsApp', href: vis.whatsapp !== false && company?.card_settings?.showWhatsApp !== false ? safeWhatsappUrl(e.whatsapp_number) : '', icon: MessageCircle, type: 'phone_click' as CardEventType },
    { label: 'Book a meeting', href: vis.calendar !== false ? safeWebUrl(e.calendar_url) : '', icon: CalendarDays, type: 'calendar_click' as CardEventType },
  ].filter(r => r.href && r.label);
  const subtitle = [e.job_title, brand].filter(Boolean).join(' · ');

  return <CardShell employee={e} company={company} themeName={theme} qrDataUrl={qrDataUrl} isPreview={isPreview} hideActionDock>
    {({ openExchangeModal, openQrModal, saveContact }) => (
      <PullDownQr qrDataUrl={qrDataUrl} name={e.full_name || 'this card'} onOpenQr={openQrModal} isPreview={isPreview} qrBackground={dark ? '#0b1220' : '#f3f4f6'} qrInk={dark ? '#f9fafb' : '#111827'}>
      <article className={`classic${dark ? ' classic-dark' : ''}`} style={{
        '--cl-base': accent,
        '--cl-on-base': accentInk(accent),
        '--cl-on-light': accentOnSurface(accent, '#ffffff'),
        '--cl-dark-accent': darkAccent,
        '--cl-dark-on-accent': accentInk(darkAccent),
      } as CSSProperties}>
        <div className="classic-card">
          <header className="classic-banner">
            <button type="button" className="classic-round" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
          </header>
          <div className="classic-head">
            <div className="classic-photo">{e.profile_photo_url ? <img src={e.profile_photo_url} alt={e.full_name} /> : <span>{initials}</span>}</div>
            {(company?.logo_url || brand) && <div className="classic-logo"><CardBrandLogo company={company} label={brand} /></div>}
          </div>
          <div className="classic-body">
            <h1>{e.full_name}</h1>
            {subtitle && <p className="classic-sub">{subtitle}</p>}
            <button type="button" className="classic-save" onClick={saveContact}><ArrowDownToLine size={18} />Save Contact</button>
            <nav className="classic-links" aria-label="Contact links">
              {rows.map((r, i) => (
                <a key={`${r.label}-${i}`} href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => log(r.type)}>
                  <r.icon size={20} aria-hidden="true" /><strong>{r.label}</strong>
                </a>
              ))}
            </nav>
            <button type="button" className="classic-exchange" onClick={openExchangeModal}><Users size={16} />Exchange details</button>
            <footer className="classic-footer">Made with <a href="/">heyheyy<span aria-hidden="true">↗</span></a></footer>
          </div>
        </div>
      </article>
      </PullDownQr>
    )}
  </CardShell>;
}
