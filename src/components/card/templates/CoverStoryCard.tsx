import { CSSProperties } from 'react';
import { CalendarDays, Globe, Link, Mail, MessageCircle, Phone, Send } from 'lucide-react';
import { CardEventType, CompanySettings, Employee } from '../../../types';
import { accentInk, accentOnSurface, normalizeAccent } from '../../../utils/accent';
import { cleanCustomLinks } from '../../../utils/custom-links';
import { dataStore } from '../../../lib/store';
import {
  resolveCardCompanyName,
  safeMailtoUrl,
  safeTelUrl,
  safeWebUrl,
  safeWhatsappUrl,
} from '../../../utils/presentation';
import { CardShell } from '../CardShell';
import { PullDownQr } from '../PullDownQr';
import { CardBrandLogo } from './CardBrandLogo';
import './cover-story-card.css';

interface Props {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

const themeAccents: Record<string, string> = {
  ivory: '#c8b978',
  frost: '#5798b7',
  emerald: '#56836a',
  indigo: '#645aa8',
  sunset: '#c6533d',
  obsidian: '#72809a',
  dark: '#72809a',
};

/**
 * An image-led card with one quiet colour thread: portrait and brand plate overlap
 * the cover, contact methods stay unboxed, and the accent is reserved for icons
 * and the share action.
 */
export function CoverStoryCard({ employee: e, company, theme, qrDataUrl, isPreview = false }: Props) {
  const brand = resolveCardCompanyName(e, company);
  const initials = (e.full_name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();
  const customAccent = normalizeAccent(e.accent_color);
  const companyAccent = normalizeAccent(company?.primary_color);
  const accent = customAccent || companyAccent || themeAccents[theme] || themeAccents.ivory;
  const visibility = e.channel_visibility || {};
  const log = (type: CardEventType) => { if (!isPreview) void dataStore.logEvent(e.id, type); };

  const channels = [
    ...cleanCustomLinks(e.custom_links).map(item => ({
      label: item.label,
      detail: '',
      href: item.url,
      icon: Link,
      type: 'website_click' as CardEventType,
    })),
    {
      label: e.email,
      detail: 'Work',
      href: visibility.email !== false ? safeMailtoUrl(e.email) : '',
      icon: Mail,
      type: 'email_click' as CardEventType,
    },
    {
      label: e.phone,
      detail: 'Cell',
      href: visibility.phone !== false && company?.card_settings?.showDirectCall !== false ? safeTelUrl(e.phone) : '',
      icon: Phone,
      type: 'phone_click' as CardEventType,
    },
    {
      label: 'Connect on LinkedIn',
      detail: '',
      href: visibility.linkedin !== false ? safeWebUrl(e.linkedin_url) : '',
      icon: Link,
      type: 'linkedin_click' as CardEventType,
    },
    {
      label: (e.website_url || '').replace(/^https?:\/\//, '').replace(/\/$/, ''),
      detail: '',
      href: visibility.website !== false ? safeWebUrl(e.website_url) : '',
      icon: Globe,
      type: 'website_click' as CardEventType,
    },
    {
      label: 'Message on WhatsApp',
      detail: '',
      href: visibility.whatsapp !== false && company?.card_settings?.showWhatsApp !== false ? safeWhatsappUrl(e.whatsapp_number) : '',
      icon: MessageCircle,
      type: 'phone_click' as CardEventType,
    },
    {
      label: 'Book a meeting',
      detail: '',
      href: visibility.calendar !== false ? safeWebUrl(e.calendar_url) : '',
      icon: CalendarDays,
      type: 'calendar_click' as CardEventType,
    },
  ].filter(channel => channel.href && channel.label);

  const style = {
    '--cover-story-accent': accent,
    '--cover-story-on-accent': accentInk(accent),
    '--cover-story-focus': accentOnSurface(accent, '#fbfaf6'),
  } as CSSProperties;

  return (
    <CardShell employee={e} company={company} themeName={theme} qrDataUrl={qrDataUrl} isPreview={isPreview} hideActionDock>
      {({ openQrModal }) => (
        <PullDownQr
          qrDataUrl={qrDataUrl}
          name={e.full_name || 'this card'}
          onOpenQr={openQrModal}
          isPreview={isPreview}
          qrBackground={accent}
          qrInk={accentInk(accent)}
          sheetBackground="#fbfaf6"
          showFloatingTrigger={false}
        >
        <article className={`cover-story-card${isPreview ? ' cover-story-preview' : ''}`} style={style}>
          <header className={`cover-story-hero${e.cover_photo_url ? ' has-cover' : ''}`}>
            {e.cover_photo_url && (
              <img
                className="cover-story-cover"
                src={e.cover_photo_url}
                alt=""
                style={{ objectPosition: `${e.artwork_settings?.focal_x ?? 50}% center` }}
              />
            )}
            {e.cover_photo_url && (
              <span
                aria-hidden="true"
                className="cover-story-cover-shade"
                style={{ opacity: Math.min(40, Math.max(0, e.artwork_settings?.overlay_strength ?? 0)) / 100 }}
              />
            )}

            <div className="cover-story-portrait">
              {e.profile_photo_url
                ? <img src={e.profile_photo_url} alt={e.full_name} />
                : <span aria-label={e.full_name}>{initials || '—'}</span>}
            </div>

            {(company?.logo_url || brand) && (
              <div className="cover-story-brand-plate">
                <CardBrandLogo company={company} label={brand} />
              </div>
            )}
          </header>

          <div className="cover-story-content">
            <section className="cover-story-identity">
              <h1>{e.full_name || 'Your name'}</h1>
              {e.job_title && <p>{e.job_title}</p>}
              {brand && <p>{brand}</p>}
            </section>

            {channels.length > 0 && (
              <nav className="cover-story-channels" aria-label="Contact details">
                {channels.map(channel => (
                  <a
                    key={`${channel.type}-${channel.label}`}
                    href={channel.href}
                    target={channel.href.startsWith('http') ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    onClick={() => log(channel.type)}
                  >
                    <span className="cover-story-channel-icon"><channel.icon size={17} strokeWidth={2} aria-hidden="true" /></span>
                    <span className="cover-story-channel-copy">
                      <strong>{channel.label}</strong>
                      {channel.detail && <small>{channel.detail}</small>}
                    </span>
                  </a>
                ))}
              </nav>
            )}
          </div>

          <footer className="cover-story-footer">
            <button type="button" onClick={() => { log('share'); openQrModal(); }}>
              <Send size={18} fill="currentColor" aria-hidden="true" />
              Share card
            </button>
          </footer>
        </article>
        </PullDownQr>
      )}
    </CardShell>
  );
}
