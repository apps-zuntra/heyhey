import { CSSProperties, ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, ArrowDownToLine, CalendarDays, Globe, Link, Mail, MessageCircle, Phone, QrCode, Users, type LucideIcon } from 'lucide-react';
import { Employee, CompanySettings, CardEventType } from '../../../types';
import { CardShell } from '../CardShell';
import { dataStore } from '../../../lib/store';
import { safeWebUrl, safeMailtoUrl, safeTelUrl, safeWhatsappUrl, resolveCardCompanyName } from '../../../utils/presentation';
import { normalizeAccent } from '../../../utils/accent';
import { cleanCustomLinks } from '../../../utils/custom-links';
import { CardBrandLogo } from './CardBrandLogo';
import './showpiece-card.css';

interface Props { employee: Employee; company: CompanySettings | null; theme: string; qrDataUrl: string; isPreview?: boolean }
type Channel = { label: string; value: string; href: string; icon: LucideIcon; type: CardEventType };

const themeAccents: Record<string, string> = { ivory: '#315dba', emerald: '#1f6b52', indigo: '#5148a8', sunset: '#b4542f', frost: '#2f6f93', obsidian: '#3a4a63', dark: '#3a4a63' };

/** Relative luminance, so text on the accent colour is always readable. */
function inkOn(hex: string) {
  const [r, g, b] = hex.slice(1).match(/.{2}/g)!.map(v => {
    const c = parseInt(v, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#101614' : '#ffffff';
}


/** Hides the QR code above the card: pull the card down (scroll up) to reveal it, like a card held in a wallet.
 *  The card owns a fixed-height scroller, so nothing here depends on how tall its parent grows. */
function ShowpieceFrame({ className, style, qrDataUrl, name, onOpenQr, children }: { className: string; style: CSSProperties; qrDataUrl: string; name: string; onOpenQr: () => void; children: ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState(0);
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    const flow = flowRef.current;
    const qr = qrRef.current;
    if (!scroller || !flow || !qr) return;
    // The scroller's own height is fixed by the frame (flex: 1, min-height: 0), so this cannot feed back on itself.
    // Until the reader first touches the card, always rest on it (the QR image loads late and changes the strip's height).
    const touched = { value: false };
    const markTouched = () => { touched.value = true; };
    const fit = () => {
      const height = qr.offsetHeight;
      flow.style.minHeight = `${scroller.clientHeight + height}px`;
      if (!touched.value && scroller.clientHeight > 0) scroller.scrollTop = height;
    };
    const onScroll = () => setReveal(Math.max(0, Math.min(1, 1 - scroller.scrollTop / Math.max(1, qr.offsetHeight))));
    fit(); onScroll();
    const observer = new ResizeObserver(fit);
    observer.observe(scroller); observer.observe(qr);
    scroller.addEventListener('scroll', onScroll, { passive: true });
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    events.forEach(name => scroller.addEventListener(name, markTouched, { passive: true, once: true }));
    return () => { observer.disconnect(); scroller.removeEventListener('scroll', onScroll); events.forEach(name => scroller.removeEventListener(name, markTouched)); };
  }, []);
  const showQr = () => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  return <article className={className} style={style}>
    <div ref={scrollRef} className="sc-scroll" role="region" aria-label="Business card. Scroll up to reveal the QR code.">
      <div className={`sc-float-qr-wrap${reveal > 0.55 ? ' is-hidden' : ''}`}><button className="sc-float-qr" aria-label="Show my QR code" onClick={showQr}><QrCode size={21} /></button></div>
      <div ref={flowRef} className="sc-flow">
        <div ref={qrRef} className="sc-qr-reveal">
          <button type="button" onClick={onOpenQr} aria-label={`Enlarge QR code for ${name}`}>
            {qrDataUrl ? <img src={qrDataUrl} alt={`QR code for ${name}`} width={164} height={164} /> : <span role="status">Preparing QR code…</span>}
          </button>
          <p>Scan to connect</p>
        </div>
        <div className="sc-sheet">{children}</div>
      </div>
    </div>
  </article>;
}

export function ShowpieceCard({ employee: e, company, theme, qrDataUrl, isPreview = false }: Props) {
  const variant = e.card_template || 'poster';
  const vis = e.channel_visibility || {};
  const customAccent = normalizeAccent(e.accent_color);
  const brandColor = /^#[0-9a-f]{6}$/i.test(company?.primary_color || '') ? company!.primary_color : '';
  const accent = customAccent || brandColor || themeAccents[theme] || themeAccents.ivory;
  const onAccent = inkOn(accent);
  const brand = resolveCardCompanyName(e, company);
  const initials = (e.full_name ?? '').split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase();
  const words = (e.full_name || '').trim().split(/\s+/).filter(Boolean);
  const log = (type: CardEventType) => { if (!isPreview) void dataStore.logEvent(e.id, type); };

  const customChannels: Channel[] = cleanCustomLinks(e.custom_links).map(l => ({ label: l.label, value: l.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), href: l.url, icon: Link, type: 'website_click' as CardEventType }));
  const channels: Channel[] = [
    ...customChannels,
    { label: 'Email', value: e.email, href: vis.email !== false ? safeMailtoUrl(e.email) : '', icon: Mail, type: 'email_click' as CardEventType },
    { label: 'Call', value: e.phone, href: vis.phone !== false && company?.card_settings?.showDirectCall !== false ? safeTelUrl(e.phone) : '', icon: Phone, type: 'phone_click' as CardEventType },
    { label: 'LinkedIn', value: 'Connect professionally', href: vis.linkedin !== false ? safeWebUrl(e.linkedin_url) : '', icon: Link, type: 'linkedin_click' as CardEventType },
    { label: 'Website', value: (e.website_url || '').replace(/^https?:\/\//, ''), href: vis.website !== false ? safeWebUrl(e.website_url) : '', icon: Globe, type: 'website_click' as CardEventType },
    { label: 'Instagram', value: 'Follow on Instagram', href: safeWebUrl(e.instagram_url), icon: Link, type: 'website_click' as CardEventType },
    ...(vis.whatsapp !== false && company?.card_settings?.showWhatsApp !== false && safeWhatsappUrl(e.whatsapp_number)
      ? [{ label: 'WhatsApp', value: 'Message me', href: safeWhatsappUrl(e.whatsapp_number), icon: MessageCircle, type: 'phone_click' as CardEventType }] : []),
    ...(vis.calendar !== false && safeWebUrl(e.calendar_url)
      ? [{ label: 'Book a time', value: 'Find a time to meet', href: safeWebUrl(e.calendar_url), icon: CalendarDays, type: 'calendar_click' as CardEventType }] : []),
  ].filter(c => c.href);

  const photo = (cls: string) => <div className={cls}>{e.profile_photo_url ? <img src={e.profile_photo_url} alt={e.full_name} /> : <span>{initials}</span>}</div>;
  const link = (c: Channel, cls = 'sc-link') => (
    <a key={c.label} className={cls} href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => log(c.type)}>
      <span className="sc-link-icon"><c.icon size={19} /></span>
      <span className="sc-link-text"><strong>{c.label}</strong><small>{c.value}</small></span>
      <ArrowUpRight size={16} className="sc-link-go" />
    </a>
  );

  return <CardShell employee={e} company={company} themeName={theme} qrDataUrl={qrDataUrl} isPreview={isPreview} hideActionDock>
    {({ openExchangeModal, openQrModal, saveContact }) => {
      const actions = (
        <div className="sc-actions">
          <button className="sc-save" onClick={saveContact}><ArrowDownToLine size={18} /><span>Save contact</span></button>
          <button className="sc-exchange" onClick={openExchangeModal}><Users size={18} /><span>Exchange details</span></button>
        </div>
      );
      // One solid QR button that stays pinned while the card scrolls, instead of a faint one inside each header.
      const qrButton = null;
      const footer = <footer className="sc-footer"><span>Made with <a href="/">heyheyy<span aria-hidden="true">↗</span></a></span><button onClick={openQrModal}>Share profile <ArrowUpRight size={13} /></button></footer>;
      const bio = e.bio ? <section className="sc-bio"><h2>About</h2><p>{e.bio}</p></section> : null;
      const brandMark = (brand || company?.logo_url) ? <CardBrandLogo company={company} label={brand} /> : <span />;

      let body;
      if (variant === 'poster') {
        body = <>
          <header className="sc-poster-top">
            <div className="sc-topline">{brandMark}{qrButton}</div>
            <h1 className="sc-poster-name">{words.map((w, i) => <span key={i}>{w}</span>)}</h1>
            {e.job_title && <p className="sc-pill">{e.job_title}</p>}
            {photo('sc-poster-photo')}
          </header>
          <div className="sc-poster-body">
            {actions}
            <div className="sc-stack">{channels.map(c => link(c, 'sc-link sc-link-pill'))}</div>
            {bio}
            {footer}
          </div>
        </>;
      } else if (variant === 'bento') {
        body = <div className="sc-bento-wrap">
          <div className="sc-bento-grid">
            <div className="sc-tile sc-tile-hero">
              {e.profile_photo_url ? <img src={e.profile_photo_url} alt={e.full_name} /> : <span className="sc-initials">{initials}</span>}
              <div className="sc-tile-hero-text"><h1>{e.full_name}</h1>{e.job_title && <p>{e.job_title}</p>}{brand && <small>{brand}</small>}</div>
              {qrButton}
            </div>
            <button className="sc-tile sc-tile-save" onClick={saveContact}><ArrowDownToLine size={26} /><span>Save contact</span></button>
            <button className="sc-tile sc-tile-exchange" onClick={openExchangeModal}><Users size={26} /><span>Exchange details</span></button>
            {channels.map((c, i) => (
              <a key={c.label} className={`sc-tile sc-tile-link sc-tone-${i % 3}`} href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => log(c.type)}>
                <span className="sc-link-icon"><c.icon size={20} /></span>
                <strong>{c.label}</strong><small>{c.value}</small>
              </a>
            ))}
            {e.bio && <div className="sc-tile sc-tile-wide"><h2>About</h2><p>{e.bio}</p></div>}
          </div>
          {footer}
        </div>;
      } else if (variant === 'aura') {
        body = <>
          <div className="sc-aura-glow" aria-hidden="true" />
          <div className="sc-aura-inner">
            <div className="sc-topline">{brandMark}{qrButton}</div>
            {photo('sc-aura-photo')}
            <h1>{e.full_name}</h1>
            {e.job_title && <p className="sc-aura-role">{e.job_title}</p>}
            {brand && <p className="sc-chip">{brand}</p>}
            {actions}
            <div className="sc-stack">{channels.map(c => link(c, 'sc-link sc-link-glass'))}</div>
            {bio}
            {footer}
          </div>
        </>;
      } else if (variant === 'credit') {
        body = <>
          <div className="sc-credit-stage">
            <div className="sc-credit-card" role="img" aria-label={`Business card for ${e.full_name}`}>
              <div className="sc-credit-top">{brandMark}{qrDataUrl && <img className="sc-credit-qr" src={qrDataUrl} alt="" />}</div>
              <div className="sc-credit-name"><strong>{e.full_name}</strong>{e.job_title && <span>{e.job_title}</span>}</div>
            </div>
          </div>
          <div className="sc-credit-body">
            <div className="sc-credit-hello">{photo('sc-credit-photo')}<div><small>Nice to meet you</small><strong>Hi, I’m {words[0] || 'here'}</strong></div>{qrButton}</div>
            {actions}
            <div className="sc-stack">{channels.map(c => link(c))}</div>
            {bio}
            {footer}
          </div>
        </>;
      } else {
        body = <>
          <div className="sc-vivid-inner">
            <div className="sc-topline">{brandMark}{qrButton}</div>
            {photo('sc-vivid-photo')}
            <h1>{e.full_name}</h1>
            {e.job_title && <p className="sc-vivid-role">{e.job_title}</p>}
            <div className="sc-vivid-links">{channels.map(c => (
              <a key={c.label} className="sc-vivid-btn" href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => log(c.type)}>
                <c.icon size={19} /><span>{c.label === 'Website' || c.label === 'Email' || c.label === 'Call' ? c.value || c.label : c.label}</span><ArrowUpRight size={16} />
              </a>))}
            </div>
            <div className="sc-vivid-actions">
              <button className="sc-save" onClick={saveContact}><ArrowDownToLine size={18} /><span>Save contact</span></button>
              <button className="sc-exchange" onClick={openExchangeModal}><Users size={18} /><span>Exchange details</span></button>
            </div>
            {bio}
            {footer}
          </div>
        </>;
      }
      return <ShowpieceFrame className={`showpiece sc-${variant}${isPreview ? ' sc-preview' : ''}`} style={{ '--sc-accent': accent, '--sc-on-accent': onAccent } as CSSProperties} qrDataUrl={qrDataUrl} name={e.full_name || 'this card'} onOpenQr={openQrModal}>{body}</ShowpieceFrame>;
    }}
  </CardShell>;
}
