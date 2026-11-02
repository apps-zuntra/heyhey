import { CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { normalizeAccent } from '../../../utils/accent';
import { ArrowUpRight, QrCode, CalendarDays, ArrowDownToLine, Mail, Phone, Globe, Link, MessageCircle, MapPin, Send } from 'lucide-react';
import { Employee, CompanySettings, CardEventType } from '../../../types';
import { CardShell } from '../CardShell';
import { dataStore } from '../../../lib/store';
import { safeWebUrl, safeMailtoUrl, safeTelUrl, safeWhatsappUrl, resolveCardCompanyName } from '../../../utils/presentation';
import { CardBrandLogo } from './CardBrandLogo';
import { PullDownQr } from '../PullDownQr';
import { cleanCustomLinks } from '../../../utils/custom-links';
import './connection-card.css';

interface Props {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}
interface DesignProps extends Omit<Props, 'qrDataUrl'> {
  qrDataUrl?: string;
  saveContact: () => void;
  openExchangeModal: () => void;
  openQrModal: () => void;
}

function CardImage({ src, alt, className, fallback, focalX = 50 }: { src?: string; alt: string; className: string; fallback: string; focalX?: number }) {
  const [failed, setFailed] = useState('');
  return <div className={className}>
    {src && src !== failed
      ? <img src={src} alt={alt} style={{ objectPosition: `${focalX}% 35%` }} onError={() => setFailed(src)} />
      : <span className="connection-initials" aria-label={alt}>{fallback}</span>}
  </div>;
}

/** The same card artwork is used in the gallery and on the recipient page. */
export function ConnectionCardDesign({ employee: e, company, theme, qrDataUrl, isPreview = false, saveContact, openExchangeModal, openQrModal }: DesignProps) {
  const variant = e.card_template || 'connect';
  const isProfile = variant === 'profile';
  const isScanShare = variant === 'scan_share' || isProfile;
  const scrollRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLDivElement>(null);
  const [qrReveal, setQrReveal] = useState(0);
  useLayoutEffect(() => {
    if (!isScanShare || !scrollRef.current || !qrRef.current) return;
    scrollRef.current.scrollTop = qrRef.current.offsetHeight;
    setQrReveal(0);
  }, [isScanShare, e.id]);
  const syncQrReveal = () => {
    if (!scrollRef.current || !qrRef.current) return;
    setQrReveal(Math.max(0, 1 - scrollRef.current.scrollTop / qrRef.current.offsetHeight));
  };
  const brand = resolveCardCompanyName(e, company);
  const initials = (e.full_name || '').split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const accents: Record<string, string> = { ivory: '#315dba', frost: '#3b6487', emerald: '#286552', indigo: '#5851a1', sunset: '#9b4f38', obsidian: '#4d6078', dark: '#4d6078' };
  const customAccent = normalizeAccent(e.accent_color);
  const accent = customAccent || (/^#[0-9a-f]{6}$/i.test(company?.primary_color || '') ? company!.primary_color : accents[theme] || accents.ivory);
  const linear = accent.slice(1).match(/.{2}/g)!.map(value => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  const style = { '--connection-accent': accent, '--connection-on-accent': luminance > 0.179 ? '#000000' : '#ffffff', '--connection-qr-reveal': qrReveal } as CSSProperties;
  const vis = e.channel_visibility || {};
  const customChannels = cleanCustomLinks(e.custom_links).map(link => ({ label: link.label, sub: 'Link', value: link.label, href: link.url, icon: Link, type: 'website_click' }));
  const channels = [
    ...customChannels,
    { label: 'Email', sub: 'Email', value: e.email, href: vis.email !== false ? safeMailtoUrl(e.email) : '', icon: Mail, type: 'email_click' },
    { label: 'Phone', sub: 'Phone', value: e.phone, href: vis.phone !== false && company?.card_settings?.showDirectCall !== false ? safeTelUrl(e.phone) : '', icon: Phone, type: 'phone_click' },
    { label: 'LinkedIn', sub: 'LinkedIn', value: 'Connect on LinkedIn', href: vis.linkedin !== false ? safeWebUrl(e.linkedin_url) : '', icon: Link, type: 'linkedin_click' },
    { label: 'Website', sub: 'Website', value: e.website_url?.replace(/^https?:\/\//, '').replace(/\/$/, ''), href: vis.website !== false ? safeWebUrl(e.website_url) : '', icon: Globe, type: 'website_click' },
    { label: 'Instagram', sub: 'Instagram', value: 'Follow on Instagram', href: safeWebUrl(e.instagram_url), icon: Link, type: 'website_click' },
    { label: 'WhatsApp', sub: 'WhatsApp', value: 'Message on WhatsApp', href: vis.whatsapp !== false && company?.card_settings?.showWhatsApp !== false ? safeWhatsappUrl(e.whatsapp_number) : '', icon: MessageCircle, type: 'phone_click' },
    { label: 'Calendar', sub: 'Calendar', value: 'Book a meeting', href: vis.calendar !== false ? safeWebUrl(e.calendar_url) : '', icon: CalendarDays, type: 'calendar_click' },
  ].filter(channel => channel.href);
  const log = (type: CardEventType) => { if (!isPreview) void dataStore.logEvent(e.id, type); };
  const portraitOnly = variant === 'photo' || (variant === 'connect' && !e.cover_photo_url && !company?.logo_url && Boolean(e.profile_photo_url));
  const showAvatar = isScanShare || variant === 'centered' || variant === 'colorblock' || (variant === 'connect' && !portraitOnly);
  const showBrand = Boolean(brand || company?.logo_url);
  const headerImage = portraitOnly ? e.profile_photo_url || e.cover_photo_url : e.cover_photo_url;
  const resource = (url: string | undefined, label: string, type: CardEventType = 'website_click') => {
    const href = safeWebUrl(url);
    return href ? <a className="connection-resource" href={href} target="_blank" rel="noopener noreferrer" onClick={() => log(type)}><span>{label}</span><ArrowUpRight size={17} aria-hidden="true" /></a> : null;
  };

  const card = <article className={`connection-card connection-${variant}${isProfile ? ' connection-scan_share' : ''}${portraitOnly ? ' connection-photo-header' : ''}${isPreview ? ' connection-preview' : ''}${['obsidian', 'dark'].includes(theme) ? ' connection-dark' : ''}${customAccent ? ' connection-custom-accent' : ''}${' connection-tinted'}`} style={style}>
    {isScanShare && <button className="connection-reveal-qr" type="button" onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' })}>Show QR code</button>}
    <div ref={isScanShare ? scrollRef : undefined} className={isScanShare ? 'connection-scroll-card' : undefined} onScroll={isScanShare ? syncQrReveal : undefined} tabIndex={isScanShare ? 0 : undefined} role={isScanShare ? 'region' : undefined} aria-label={isScanShare ? 'Business card. Pull down to reveal QR code.' : undefined}>
    {isScanShare && <div ref={qrRef} className="connection-scan-qr">
      <button type="button" onClick={openQrModal} aria-label="Enlarge card QR code">
        {qrDataUrl ? <img src={qrDataUrl} alt={`QR code for ${e.full_name || 'this card'}`} width={156} height={156} /> : <span className="connection-qr-loading" role="status">Preparing QR code…</span>}
      </button>
    </div>}
    <div className={isScanShare ? 'connection-profile-panel' : undefined}>
    <header className="connection-header">
      <CardImage src={headerImage} alt={portraitOnly ? e.full_name : ''} className="connection-cover" fallback={portraitOnly ? initials : ''} focalX={portraitOnly ? 50 : e.artwork_settings?.focal_x ?? 50} />
      {headerImage && !portraitOnly && <div className="connection-cover-shade" style={{ opacity: Math.min(55, Math.max(0, e.artwork_settings?.overlay_strength ?? 0)) / 100 }} />}
      {!isScanShare && <button className="connection-share" type="button" onClick={openQrModal} aria-label="Share card and QR code"><QrCode size={19} /></button>}
    </header>
    {(showAvatar || showBrand) && <div className={`connection-images${showAvatar ? ' connection-images--portrait' : ''}`}>
      {showAvatar && <CardImage src={e.profile_photo_url} alt={e.full_name} className="connection-avatar" fallback={initials || '—'} />}
      {showBrand && <div className={`connection-logo${variant === 'company_card' ? ' connection-logo--primary' : ''}`}>
        <CardBrandLogo company={company} label={brand} />
      </div>}
    </div>}
    <div className="connection-content">
      <div className="connection-identity">
        <h1>{e.full_name || 'Your name'}</h1>
        {e.job_title && <p className="connection-role">{e.job_title}</p>}
        {brand && <p className="connection-company">{brand}</p>}
        {!isScanShare && e.location && <p className="connection-location"><MapPin size={13} aria-hidden="true" />{e.location}</p>}
      </div>
      {!isScanShare && e.bio && <p className="connection-bio">{e.bio}</p>}
      {channels.length > 0 && <nav className="connection-channels" aria-label="Contact details">
        {channels.map(channel => <a key={channel.label} href={channel.href} aria-label={`${channel.label}: ${channel.value}`} target={channel.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => log(channel.type as CardEventType)}>
          <span className="connection-channel-icon"><channel.icon size={19} strokeWidth={1.8} aria-hidden="true" /></span>
          <span>{channel.value}{isProfile && <small className="connection-channel-sub">{channel.sub}</small>}</span>
        </a>)}
      </nav>}
      {isScanShare && (e.bio || e.location) && <div className="connection-scan-about">
        {e.bio && <p className="connection-bio">{e.bio}</p>}
        {e.location && <p className="connection-location"><MapPin size={13} aria-hidden="true" />{e.location}</p>}
      </div>}
      {e.creator_details && <section className="connection-section"><h2>Selected work</h2>
        {e.creator_details.featured_project_title && (safeWebUrl(e.creator_details.featured_project_url) ? resource(e.creator_details.featured_project_url, e.creator_details.featured_project_title, 'showcase_click') : <p>{e.creator_details.featured_project_title}</p>)}
        {resource(e.creator_details.portfolio_url, 'View portfolio', 'showcase_click')}
        {resource(e.creator_details.github_url, 'Projects on GitHub')}
        {resource(e.creator_details.youtube_url, 'Watch on YouTube')}
      </section>}
      {e.product_details && <section className="connection-section"><h2>At a glance</h2><ul>{e.product_details.highlights?.map((item, i) => <li key={i}>{item}</li>)}</ul>{resource(e.product_details.brochure_url, 'View brochure', 'showcase_click')}</section>}
      <div className="connection-actions">
        <button type="button" className="connection-save" onClick={saveContact}><ArrowDownToLine size={18} aria-hidden="true" />Save contact</button>
        <button type="button" className="connection-exchange" onClick={openExchangeModal}>Exchange details</button>
      </div>
      {!isScanShare && <footer className="connection-footer"><a href="/" aria-label="Made with HeyHeyy">heyheyy<span aria-hidden="true">↗</span></a></footer>}
    </div>
    </div>
    </div>
    {isScanShare && <footer className="connection-scan-footer"><button type="button" onClick={openQrModal}><Send size={17} aria-hidden="true" />Share card</button></footer>}
  </article>;
  // Scan & Share has its own pull-down QR; every other connection layout gets the shared one.
  return isScanShare ? card : <PullDownQr qrDataUrl={qrDataUrl || ''} name={e.full_name || 'this card'} onOpenQr={openQrModal} isPreview={isPreview}>{card}</PullDownQr>;
}

export function ConnectionCard(props: Props) {
  return <CardShell employee={props.employee} company={props.company} themeName={props.theme} qrDataUrl={props.qrDataUrl} isPreview={props.isPreview} hideActionDock>
    {actions => <ConnectionCardDesign {...actions} {...props} />}
  </CardShell>;
}
