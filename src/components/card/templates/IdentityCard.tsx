import { NEW_CARD_TEMPLATES } from '../../../utils/card-templates';
import { CSSProperties } from 'react';
import { ArrowUpRight, MapPin, QrCode, CalendarDays, ArrowDownToLine, Users, Mail, Phone, Globe, Link, MessageCircle } from 'lucide-react';
import { Employee, CompanySettings, CardEventType } from '../../../types';
import { CardShell } from '../CardShell';
import { dataStore } from '../../../lib/store';
import { safeWebUrl, safeMailtoUrl, safeTelUrl, safeWhatsappUrl, resolveCardCompanyName } from '../../../utils/presentation';
import { normalizeAccent } from '../../../utils/accent';
import { CardBrandLogo } from './CardBrandLogo';
import './identity-card.css';

interface Props {employee: Employee; company: CompanySettings | null; theme: string; qrDataUrl: string; isPreview?: boolean}
export function IdentityCard({employee:e, company, theme, qrDataUrl, isPreview=false}: Props) {
  const template = e.card_template || 'minimal';
  const event = e.card_type === 'event_pass' || template === 'event_pass';
  const showcase = e.card_type === 'product_showcase' || template === 'showcase';
  const creator = e.card_type === 'creator' || template === 'creator';
  const isNewTemplate = NEW_CARD_TEMPLATES.some(t => t.id === template);
  const variant = isNewTemplate ? template : event ? 'event' : showcase ? 'showcase' : creator ? 'creator' : template;
  const heroed = ['noir','coastal','glass'].includes(variant) && Boolean(e.profile_photo_url);
  const vis = e.channel_visibility || {};
  const initials = (e.full_name ?? '').split(' ').filter(Boolean).slice(0,2).map(n=>n[0]).join('');
  const themeAccents: Record<string,string> = {emerald:'#285445',indigo:'#51477a',sunset:'#885443',frost:'#456879'};
  const validBrandColor = /^#[0-9a-f]{6}$/i.test(company?.primary_color || '') ? company!.primary_color : '';
  const accent = normalizeAccent(e.accent_color) || validBrandColor || themeAccents[theme] || '#355c48';
  const coverRgb = accent.slice(1).match(/.{2}/g)?.map(value => Number.parseInt(value, 16)) || [53, 92, 72];
  const customAccent = Boolean(normalizeAccent(e.accent_color));
  const coverInk = (coverRgb[0] * 299 + coverRgb[1] * 587 + coverRgb[2] * 114) / 1000 > 155 ? '#14221b' : '#ffffff';
  const onAccent = coverInk === '#ffffff' ? '#ffffff' : '#14221b';
  const cardCompany = resolveCardCompanyName(e, company);
  const brandTitle = event ? e.event_details?.event_name || cardCompany : cardCompany;
  const log = (type: CardEventType) => {if(!isPreview) void dataStore.logEvent(e.id,type);};
  const channels = [
    {label:'Email',value:e.email,href:vis.email !== false ? safeMailtoUrl(e.email):'',icon:Mail,type:'email_click'},
    {label:'Call',value:e.phone,href:vis.phone !== false && company?.card_settings?.showDirectCall !== false ? safeTelUrl(e.phone):'',icon:Phone,type:'phone_click'},
    {label:'LinkedIn',value:'Connect professionally',href:vis.linkedin !== false ? safeWebUrl(e.linkedin_url):'',icon:Link,type:'linkedin_click'},
    {label:'Website',value:e.website_url ? e.website_url.replace(/^https?:\/\//,'') : '',href:vis.website !== false ? safeWebUrl(e.website_url):'',icon:Globe,type:'website_click'},
  ].filter(c=>c.href);
  const quick = [
    ...channels.map(c => ({label:c.label,href:c.href,icon:c.icon,type:c.type as CardEventType})),
    ...(vis.whatsapp !== false && company?.card_settings?.showWhatsApp !== false && safeWhatsappUrl(e.whatsapp_number) ? [{label:'WhatsApp',href:safeWhatsappUrl(e.whatsapp_number),icon:MessageCircle,type:'phone_click' as CardEventType}] : []),
    ...(vis.calendar !== false && safeWebUrl(e.calendar_url) ? [{label:'Book a time',href:safeWebUrl(e.calendar_url),icon:CalendarDays,type:'calendar_click' as CardEventType}] : []),
  ];
  const webLink = (url: string | undefined, label: string, type: CardEventType='website_click') => safeWebUrl(url) ? <a className="identity-resource" href={safeWebUrl(url)} target="_blank" rel="noopener noreferrer" onClick={()=>log(type)}><span>{label}</span><ArrowUpRight size={18}/></a> : null;
  return <CardShell employee={e} company={company} themeName={theme} qrDataUrl={qrDataUrl} isPreview={isPreview} hideActionDock>
    {({openExchangeModal, openQrModal, saveContact}) => <article className={`identity-card identity-${variant}${heroed ? ' identity-heroed' : ''}${customAccent ? ' identity-custom-accent' : ''}`} style={{'--identity-accent':accent,'--identity-cover-ink':coverInk,'--identity-on-accent':onAccent} as CSSProperties}>
      <header className="identity-cover">
        {e.cover_photo_url && (
          <img src={e.cover_photo_url} alt="" className="identity-cover-image" style={{ objectPosition: `${e.artwork_settings?.focal_x ?? 50}% center` }} />
        )}
        {e.cover_photo_url && (
          <span aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: Math.min(55, Math.max(0, e.artwork_settings?.overlay_strength ?? 18)) / 100 }} />
        )}
        <div className="identity-cover-pattern" aria-hidden="true"/>
        <div className="identity-topline">{(brandTitle || company?.logo_url) ? <CardBrandLogo company={company} label={brandTitle} /> : <div/>}<button aria-label="Share card and QR code" onClick={openQrModal}><QrCode size={19}/></button></div>
        {event && <div className="identity-event-label"><span>EVENT PROFILE</span><strong>{e.event_details?.pass_role || 'Attendee'}</strong></div>}
        {showcase && <div className="identity-cover-caption">{e.product_details?.price_label && <span>{e.product_details.price_label}</span>}</div>}
      </header>
      <div className="identity-body">
        <div className="identity-avatar">{e.profile_photo_url ? <img src={e.profile_photo_url} alt={e.full_name}/> : <span>{initials}</span>}</div>
        <div className="identity-intro">
          {creator && e.creator_details?.creator_badge && <span className="identity-eyebrow">{e.creator_details.creator_badge}</span>}
          <h1>{showcase ? e.product_details?.item_name || e.full_name : e.full_name}</h1>
          <p className="identity-role">{showcase ? e.product_details?.tagline || e.job_title : e.job_title}</p>
          {e.location && <p className="identity-location"><MapPin size={13}/>{e.location}</p>}
        </div>
        <div className="identity-primary-actions"><button className="identity-save" onClick={showcase ? openExchangeModal : saveContact}>{showcase ? <ArrowUpRight size={18}/> : <ArrowDownToLine size={18}/>}<span>{showcase ? e.product_details?.cta_label || 'Make an enquiry' : 'Save contact'}</span></button><button className="identity-exchange" onClick={showcase ? saveContact : openExchangeModal}>{showcase ? <ArrowDownToLine size={18}/> : <Users size={18}/>}<span>{showcase ? 'Save contact' : 'Exchange details'}</span></button></div>
        {!showcase && !event && quick.length>0 && <nav className="identity-quick" aria-label="Quick contact">{quick.map(q=><a key={q.label} href={q.href} aria-label={q.label} title={q.label} target={q.href.startsWith('http') ? '_blank':undefined} rel="noopener noreferrer" onClick={()=>log(q.type)}><q.icon size={19}/></a>)}</nav>}
        {e.bio && <section className="identity-section"><h2>{showcase ? 'About this collection' : 'A little about me'}</h2><p className="identity-bio">{e.bio}</p></section>}
        {event && <section className="identity-ticket"><div className="identity-eyebrow">YOUR EVENT CONNECTION</div><h2>{e.event_details?.event_name}</h2>{e.event_details?.event_dates && <p><CalendarDays size={16}/>{e.event_details.event_dates}</p>}{e.event_details?.venue && <p><MapPin size={16}/>{e.event_details.venue}</p>}{webLink(e.event_details?.schedule_url,'Explore the schedule')}<button className="identity-pass-qr" onClick={openQrModal}>{qrDataUrl && <img src={qrDataUrl} alt="QR code to this public profile"/>}<span>Scan to connect<small>Public profile · not an admission ticket</small></span></button></section>}
        {e.product_details && <section className="identity-section"><h2>At a glance</h2><div className="identity-highlights">{e.product_details.highlights?.map((item,i)=><span key={i}>{item}</span>)}</div>{webLink(e.product_details.brochure_url,'View the brochure','showcase_click')}</section>}
        {e.creator_details && <section className="identity-section"><h2>Selected work</h2>{e.creator_details.featured_project_title && (safeWebUrl(e.creator_details.featured_project_url) ? webLink(e.creator_details.featured_project_url,e.creator_details.featured_project_title,'showcase_click') : <p>{e.creator_details.featured_project_title}</p>)}{webLink(e.creator_details.portfolio_url,'Explore my portfolio','showcase_click')}{webLink(e.creator_details.github_url,'Projects on GitHub')}{webLink(e.creator_details.youtube_url,'Watch on YouTube')}</section>}
        {channels.length>0 && <section className="identity-section"><h2>{showcase ? `Connect with ${e.full_name}` : 'Let’s connect'}</h2><div className="identity-channels">{channels.map(c=><a key={c.label} href={c.href} target={c.href.startsWith('http') ? '_blank':undefined} rel="noopener noreferrer" onClick={()=>log(c.type as CardEventType)}><span className="identity-channel-icon"><c.icon size={18}/></span><span><strong>{c.label}</strong><small>{c.value}</small></span><ArrowUpRight size={16}/></a>)}</div></section>}
        {vis.calendar !== false && webLink(e.calendar_url,'Find a time to meet','calendar_click')}
        {vis.whatsapp !== false && company?.card_settings?.showWhatsApp !== false && safeWhatsappUrl(e.whatsapp_number) && webLink(safeWhatsappUrl(e.whatsapp_number),'Message on WhatsApp','phone_click')}
        <footer className="identity-footer"><span>Made with <a href="/">heyheyy<span aria-hidden="true">↗</span></a></span><button onClick={openQrModal}>Share profile <ArrowUpRight size={13}/></button></footer>
      </div>
    </article>}
  </CardShell>;
}
