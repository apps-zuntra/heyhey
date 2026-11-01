import { useEffect, useMemo, useState } from 'react';
import {
  Archive, ArrowLeft, BarChart3, BookOpen, CalendarClock, Check, ChevronRight,
  CircleHelp, ExternalLink, FileText, Image, LayoutDashboard, LoaderCircle, LogOut,
  Menu, Navigation, PanelLeftClose, Plus, Search, Settings, Sparkles, Tags, X,
  History, RotateCcw, ShieldCheck, Trash2, Upload, Users,
  Building2, CreditCard, ContactRound, CalendarDays, Inbox, IdCard,
} from 'lucide-react';
import { cmsApi, configured, loadSession, restore, signIn, signOut } from './lib/api';
import type { AuditEntry, CmsSession, CmsStaff, ContentItem, ContentStatus, ContentType, DashboardData, Revision, StaffMember, StaffRole } from './types';
import brandLogoUrl from '../../public/assets/0ae4f.svg?url';

type CmsView='dashboard'|ContentType|'operations'|'settings';

const now = new Date().toISOString();
const demoItems: ContentItem[] = [
  { id:'demo-1',type:'post',title:'The new etiquette of exchanging contact details',slug:'new-contact-etiquette',excerpt:'A practical field guide for teams replacing paper cards.',body:{text:'The best digital introductions feel natural, useful, and immediate.'},seo:{title:'The new etiquette of exchanging contact details | HeyHeyy',description:'A practical guide to better professional introductions.'},status:'review',featured:true,sort_order:0,scheduled_at:null,published_at:null,created_at:now,updated_at:now,updated_by_name:'Maya Patel' },
  { id:'demo-2',type:'faq',title:'Can I update a card after sharing it?',slug:'update-a-shared-card',excerpt:'',body:{text:'Yes. Changes appear on the same shared link, so contacts always see the latest details.'},seo:{},status:'published',featured:false,sort_order:2,scheduled_at:null,published_at:now,created_at:now,updated_at:now,updated_by_name:'Elena Rostova' },
  { id:'demo-3',type:'page',title:'Digital business cards',slug:'digital-business-cards',excerpt:'One profile. Every introduction.',body:{text:'Create a polished identity that stays current everywhere it is shared.'},seo:{title:'Digital Business Cards for Modern Teams | HeyHeyy'},status:'published',featured:true,sort_order:0,scheduled_at:null,published_at:now,created_at:now,updated_at:now,updated_by_name:'Elena Rostova' },
  { id:'demo-4',type:'pricing',title:'Team & Pro',slug:'team-pro',excerpt:'For growing teams and client-facing professionals.',body:{text:'Up to 25 member cards\nTwo-way lead capture\nBrand controls'},seo:{},status:'draft',featured:true,sort_order:1,scheduled_at:null,published_at:null,created_at:now,updated_at:now,updated_by_name:'Marcus Vance' },
  { id:'demo-5',type:'navigation',title:'Primary navigation',slug:'primary-navigation',excerpt:'The links displayed in the website header.',body:{text:'Product\nSolutions\nPricing\nResources'},seo:{},status:'published',featured:false,sort_order:0,scheduled_at:null,published_at:now,created_at:now,updated_at:now,updated_by_name:'Maya Patel' },
  { id:'demo-6',type:'media',title:'Team card handoff',slug:'team-card-handoff',excerpt:'Product handoff illustration',body:{text:'/assets/team-card-handoff.png'},seo:{description:'A phone receiving a HeyHeyy digital card'},status:'published',featured:false,sort_order:0,scheduled_at:null,published_at:now,created_at:now,updated_at:now,updated_by_name:'Maya Patel' },
];

const navigation: { id: CmsView; label: string; icon: typeof FileText }[] = [
  { id:'dashboard', label:'Overview', icon:LayoutDashboard },
  { id:'operations', label:'Platform operations', icon:Building2 },
  { id:'post', label:'Stories', icon:BookOpen },
  { id:'page', label:'Pages', icon:FileText },
  { id:'faq', label:'Help & FAQs', icon:CircleHelp },
  { id:'pricing', label:'Pricing', icon:Tags },
  { id:'navigation', label:'Navigation', icon:Navigation },
  { id:'media', label:'Media', icon:Image },
];

const typeLabels: Record<ContentType, string> = { post:'story', page:'page', faq:'FAQ', pricing:'plan', navigation:'menu', media:'asset' };
const statusLabels: Record<ContentStatus, string> = { draft:'Draft', review:'In review', approved:'Approved', scheduled:'Scheduled', published:'Live', archived:'Archived' };

function initials(value: string) { return value.split(/\s+/).map(part => part[0]).join('').slice(0,2).toUpperCase(); }
function niceDate(value: string | null) { return value ? new Intl.DateTimeFormat('en', { day:'numeric', month:'short', year:'numeric' }).format(new Date(value)) : '—'; }
function newItem(type: ContentType): ContentItem {
  return { id:'', type, title:'', slug:'', excerpt:'', body:{text:''}, seo:{title:'',description:''}, status:'draft', featured:false, sort_order:0, scheduled_at:null, published_at:null, assigned_to:null, created_at:now, updated_at:now };
}

function Login({ onAuthenticated, onDemo }:{ onAuthenticated:(session:CmsSession,staff:CmsStaff)=>void; onDemo:()=>void }) {
  const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  async function submit(e:React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try { const session=await signIn(email,password); const staff=await restore(session); onAuthenticated(session,staff); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Sign in failed.'); }
    finally { setBusy(false); }
  }
  return <main className="login-shell">
    <section className="login-story" aria-label="HeyHeyy CMS introduction">
      <a className="brand brand-light" href="/" aria-label="HeyHeyy home"><img className="brand-logo" src={brandLogoUrl} alt=""/><small>CMS</small></a>
      <div className="story-copy">
        <p className="story-kicker">Editorial desk</p>
        <h1>Shape what the world sees.</h1>
        <p>Write, review and publish HeyHeyy’s website from one calm, accountable workspace.</p>
      </div>
      <div className="story-proof"><span>Draft</span><i/><span>Review</span><i/><strong>Live</strong></div>
    </section>
    <section className="login-panel">
      <div className="login-card">
        <p className="login-context">HeyHeyy CMS</p><h2>Welcome back</h2><p>Use your approved HeyHeyy staff account.</p>
        <form onSubmit={submit}>
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@heyheyy.com" required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required /></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="primary wide" disabled={busy || !configured}>{busy?<LoaderCircle className="spin"/>:null}{configured?'Sign in to CMS':'Connect Supabase first'}</button>
        </form>
        <button className="demo-link" onClick={onDemo}><Sparkles size={15}/> Explore the interface with sample content</button>
        <p className="access-note">CMS access is separate from customer workspace access. Ask a CMS owner if your account is not approved.</p>
      </div>
    </section>
  </main>;
}

function Sidebar({ view, setView, open, close, staff, demo, logout }:{ view:string;setView:(v:CmsView)=>void;open:boolean;close:()=>void;staff:CmsStaff;demo:boolean;logout:()=>void }) {
  return <><aside className={`sidebar ${open?'is-open':''}`}>
    <div className="side-head"><span className="brand"><img className="brand-logo" src={brandLogoUrl} alt="HeyHeyy"/><small>CMS</small></span><button className="icon-button close-mobile" onClick={close} aria-label="Close menu"><X/></button></div>
    <p className="workspace-label">Website CMS</p>
    <nav>{navigation.map(item=><button key={item.id} className={view===item.id?'active':''} onClick={()=>{setView(item.id);close();}}><item.icon/><span>{item.label}</span>{view===item.id&&<ChevronRight className="nav-arrow"/>}</button>)}</nav>
    <div className="side-bottom">
      {demo&&<div className="demo-badge"><Sparkles/>Preview mode</div>}
      <a href={import.meta.env.VITE_PUBLIC_SITE_URL||'/'} target="_blank" rel="noreferrer"><ExternalLink/>View website</a>
      <button className={view==='settings'?'active':''} onClick={()=>setView('settings')}><Settings/>CMS settings</button>
      <div className="person"><span className="avatar">{initials(staff.full_name)}</span><span><strong>{staff.full_name}</strong><small>{staff.role}</small></span><button onClick={logout} aria-label="Sign out"><LogOut/></button></div>
    </div>
  </aside>{open&&<button className="scrim" onClick={close} aria-label="Close menu"/>}</>;
}

function Header({ title, onMenu, action }:{ title:string;onMenu:()=>void;action?:()=>void }) {
  return <header className="topbar"><button className="icon-button menu-button" onClick={onMenu} aria-label="Open menu"><Menu/></button><div><p>Website content</p><h1>{title}</h1></div><div className="top-actions"><button className="icon-button" aria-label="Search"><Search/></button>{action&&<button className="primary" onClick={action}><Plus/>Create new</button>}</div></header>;
}

function StatusPill({ status }:{status:ContentStatus}) { return <span className={`status status-${status}`}><i/>{statusLabels[status]}</span>; }

function Dashboard({ data, items, onOpen, onCreate, onView }:{data:DashboardData;items:ContentItem[];onOpen:(i:ContentItem)=>void;onCreate:()=>void;onView:(v:'dashboard'|ContentType)=>void}) {
  const queue=items.filter(item=>item.status==='review').slice(0,3);
  return <div className="page-body dashboard">
    <section className="welcome"><div><p>{new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric'}).format(new Date())}</p><h2>What needs your attention?</h2><span>{data.review?`${data.review} item${data.review===1?' is':'s are'} waiting for review.`:'Nothing is waiting for review.'}</span></div><button className="primary" onClick={onCreate}><Plus/>Start writing</button></section>
    <section className="workflow-strip" aria-label="Publishing workflow">
      <article><span className="workflow-icon draft"><FileText/></span><div><strong>{data.drafts}</strong><small>Drafts</small></div><button onClick={()=>onView('post')}>Open</button></article>
      <article><span className="workflow-icon review"><PanelLeftClose/></span><div><strong>{data.review}</strong><small>In review</small></div><button onClick={()=>onView('post')}>Review</button></article>
      <article><span className="workflow-icon scheduled"><CalendarClock/></span><div><strong>{data.scheduled}</strong><small>Scheduled</small></div><button onClick={()=>onView('post')}>Calendar</button></article>
      <article><span className="workflow-icon live"><Check/></span><div><strong>{data.published}</strong><small>Live</small></div><button onClick={()=>onView('page')}>View</button></article>
    </section>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h3>Review queue</h3><p>Content ready for a second pair of eyes.</p></div><span className="count-chip">{queue.length}</span></div>
        <div className="queue">{queue.length?queue.map(item=><button key={item.id} onClick={()=>onOpen(item)}><span className="doc-icon"><FileText/></span><span><strong>{item.title}</strong><small>{item.updated_by_name||'HeyHeyy team'} · updated {niceDate(item.updated_at)}</small></span><ChevronRight/></button>):<div className="empty"><Check/><strong>Queue cleared</strong><p>Reviewed work will appear here.</p></div>}</div>
      </section>
      <section className="panel pulse"><div className="panel-head"><div><h3>Publishing pulse</h3><p>Current website content health.</p></div><BarChart3/></div>
        <div className="pulse-chart"><div className="ring" style={{'--live':`${data.total?Math.round(data.published/data.total*100):0}%`} as React.CSSProperties}><span><strong>{data.total?Math.round(data.published/data.total*100):0}%</strong><small>live</small></span></div><ul><li><i className="live-dot"/>Published <strong>{data.published}</strong></li><li><i className="draft-dot"/>Not live <strong>{data.total-data.published}</strong></li></ul></div>
        <div className="health-note"><Sparkles/><span><strong>Good shape.</strong> Keep pages current by reviewing older content monthly.</span></div>
      </section>
    </div>
    <section className="panel recent"><div className="panel-head"><div><h3>Recently updated</h3><p>The latest work across the website.</p></div></div><ContentTable items={data.recent.length?data.recent:items.slice(0,5)} onOpen={onOpen}/></section>
  </div>;
}

function ContentTable({items,onOpen}:{items:ContentItem[];onOpen:(i:ContentItem)=>void}) {
  return <div className="table-wrap"><table><thead><tr><th>Content</th><th>Status</th><th>Last updated</th><th>Owner / assignee</th><th/></tr></thead><tbody>{items.map(item=><tr key={item.id} onClick={()=>onOpen(item)}><td><span className="table-title"><span className="doc-icon"><FileText/></span><span><strong>{item.title||'Untitled'}</strong><small>/{item.slug||'no-slug'}</small></span></span></td><td><StatusPill status={item.status}/></td><td>{niceDate(item.updated_at)}</td><td>{item.assigned_to_name||item.created_by_name||item.updated_by_name||'HeyHeyy team'}</td><td><ChevronRight/></td></tr>)}</tbody></table>{!items.length&&<div className="empty"><FileText/><strong>No accessible content</strong><p>Create content or ask an admin to assign it to you.</p></div>}</div>;
}

function Library({type,items,onOpen,onCreate}:{type:ContentType;items:ContentItem[];onOpen:(i:ContentItem)=>void;onCreate:()=>void}) {
  const [query,setQuery]=useState(''); const [filter,setFilter]=useState<ContentStatus|'all'>('all');
  const visible=items.filter(i=>i.type===type&&(filter==='all'||i.status===filter)&&`${i.title} ${i.slug}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="page-body library"><div className="library-tools"><label className="search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${typeLabels[type]}s`}/></label><div className="filters">{(['all','draft','review','approved','scheduled','published'] as const).map(value=><button key={value} className={filter===value?'active':''} onClick={()=>setFilter(value)}>{value==='all'?'All':statusLabels[value]}</button>)}</div></div>
    <section className="panel"><div className="panel-head"><div><h3>{navigation.find(n=>n.id===type)?.label}</h3><p>{visible.length} {visible.length===1?typeLabels[type]:`${typeLabels[type]}s`}</p></div><button className="primary compact" onClick={onCreate}><Plus/>New {typeLabels[type]}</button></div><ContentTable items={visible} onOpen={onOpen}/></section>
  </div>;
}

function Editor({initial,onBack,onSave,onArchive,onRestore,onUpload,revisions,busy,role,staffOptions}:{initial:ContentItem;onBack:()=>void;onSave:(i:ContentItem)=>void;onArchive:(i:ContentItem)=>void;onRestore:(r:Revision)=>void;onUpload:(f:File)=>Promise<string>;revisions:Revision[];busy:boolean;role:StaffRole;staffOptions:StaffMember[]}) {
  const [item,setItem]=useState(initial); const [tab,setTab]=useState<'content'|'seo'|'history'>('content');
  const set=<K extends keyof ContentItem>(key:K,value:ContentItem[K])=>setItem(old=>({...old,[key]:value}));
  function changeTitle(title:string){setItem(old=>({...old,title,slug:old.id?old.slug:title.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')}));}
  const permittedStatuses:ContentStatus[]=role==='editor'?['draft','review']:role==='reviewer'?['draft','review','approved']:role==='publisher'?['draft','review','approved','scheduled','published']:['draft','review','approved','scheduled','published'];
  return <div className="editor-shell">
    <div className="editor-bar"><button className="back-button" onClick={onBack}><ArrowLeft/>Back</button><span className="save-state"><i/>Changes stay private until you publish.</span><div><button className="secondary" onClick={()=>onSave({...item,status:'draft'})} disabled={busy}>Save draft</button><button className="primary" onClick={()=>onSave(item)} disabled={busy}>{busy?<LoaderCircle className="spin"/>:null}Save changes</button></div></div>
    <div className="editor-layout"><main className="editor-main"><div className="editor-title"><span>{initial.id?'Edit':'New'} {typeLabels[item.type]}</span><input value={item.title} onChange={e=>changeTitle(e.target.value)} placeholder={item.type==='faq'?'Type the question…':'Give it a clear title…'} aria-label="Title"/></div>
      <div className="editor-tabs"><button className={tab==='content'?'active':''} onClick={()=>setTab('content')}>Content</button><button className={tab==='seo'?'active':''} onClick={()=>setTab('seo')}>Search & sharing</button>{item.id&&<button className={tab==='history'?'active':''} onClick={()=>setTab('history')}>History</button>}</div>
      {tab==='content'?<div className="form-stack">
        <label>URL slug<div className="slug-field"><span>/</span><input value={item.slug} onChange={e=>set('slug',e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,''))}/></div></label>
        {item.type!=='faq'&&item.type!=='navigation'&&<label>Summary<textarea rows={3} value={item.excerpt} onChange={e=>set('excerpt',e.target.value)} placeholder="A short, useful description."/></label>}
        {item.type==='post'&&<div className="field-grid"><label>Category<input value={String(item.body.category||'')} onChange={e=>set('body',{...item.body,category:e.target.value})}/></label><label>Author<input value={String(item.body.author||'')} onChange={e=>set('body',{...item.body,author:e.target.value})}/></label><label>Author role<input value={String(item.body.author_role||'')} onChange={e=>set('body',{...item.body,author_role:e.target.value})}/></label><label>Read time<input value={String(item.body.read_time||'5 min read')} onChange={e=>set('body',{...item.body,read_time:e.target.value})}/></label></div>}
        {item.type==='pricing'&&<div className="field-grid"><label>Monthly price<input value={String(item.body.price_monthly||'')} onChange={e=>set('body',{...item.body,price_monthly:e.target.value})}/></label><label>Annual price<input value={String(item.body.price_annual||'')} onChange={e=>set('body',{...item.body,price_annual:e.target.value})}/></label><label>Badge<input value={String(item.body.badge||'')} onChange={e=>set('body',{...item.body,badge:e.target.value})}/></label><label>Billing period<input value={String(item.body.period||'per month')} onChange={e=>set('body',{...item.body,period:e.target.value})}/></label></div>}
        {item.type==='media'&&<label className="upload-box"><Upload/><span><strong>Upload a file</strong><small>PNG, JPG, WebP, GIF, SVG or PDF · up to 5 MB</small></span><input type="file" accept="image/*,.pdf" onChange={async e=>{const file=e.target.files?.[0];if(file){const url=await onUpload(file);set('body',{...item.body,text:url,url});}}}/></label>}
        <label>{item.type==='faq'?'Answer':item.type==='media'?'File URL':item.type==='navigation'?'Links, one per line':item.type==='pricing'?'Features, one per line':'Body'}<textarea className="body-input" rows={14} value={String(item.body.text||'')} onChange={e=>set('body',{...item.body,text:e.target.value})} placeholder="Start writing…"/></label>
      </div>:tab==='seo'?<div className="form-stack"><label>SEO title<input value={String(item.seo.title||'')} onChange={e=>set('seo',{...item.seo,title:e.target.value})} placeholder={item.title||'Page title'}/><small>{String(item.seo.title||'').length}/60 characters</small></label><label>Meta description<textarea rows={4} value={String(item.seo.description||'')} onChange={e=>set('seo',{...item.seo,description:e.target.value})} placeholder="Explain why someone should open this page."/><small>{String(item.seo.description||'').length}/160 characters</small></label><div className="search-preview"><small>heyheyy.com › {item.slug||'page'}</small><strong>{String(item.seo.title||item.title||'Page title')}</strong><p>{String(item.seo.description||item.excerpt||'Your search description will appear here.')}</p></div></div>:<div className="revision-list">{revisions.length?revisions.map(r=><article key={r.id}><History/><span><strong>{niceDate(r.created_at)}</strong><small>Saved by {r.created_by_name}</small></span><button className="secondary" onClick={()=>onRestore(r)}><RotateCcw/>Restore</button></article>):<div className="empty"><History/><strong>No earlier versions</strong><p>Versions appear after the first update.</p></div>}</div>}
    </main><aside className="publish-rail"><div className="rail-head"><h3>Publishing</h3><StatusPill status={item.status}/></div><label>Status<select value={item.status} onChange={e=>set('status',e.target.value as ContentStatus)}>{permittedStatuses.map(status=><option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>{item.status==='scheduled'&&<label>Publish date<input type="datetime-local" value={item.scheduled_at?.slice(0,16)||''} onChange={e=>set('scheduled_at',e.target.value?new Date(e.target.value).toISOString():null)}/></label>}{['admin','owner'].includes(role)&&<label>Assigned editor<select value={item.assigned_to||''} onChange={e=>set('assigned_to',e.target.value||null)}><option value="">Unassigned</option>{staffOptions.filter(s=>s.role==='editor').map(s=><option key={s.id} value={s.id}>{s.full_name}</option>)}</select></label>}<div className="permission-note"><ShieldCheck/><span><strong>{role}</strong>{role==='editor'?'Own drafts and assigned content':role==='reviewer'?'Review and approve content':role==='publisher'?'Publish approved content':'Full content control'}</span></div><label className="toggle-row"><span><strong>Featured</strong><small>Give this item priority.</small></span><input type="checkbox" checked={item.featured} onChange={e=>set('featured',e.target.checked)}/></label><div className="rail-meta"><span>Owner <strong>{item.created_by_name||'You'}</strong></span><span>Reviewer <strong>{item.reviewed_by_name||'—'}</strong></span><span>Created <strong>{niceDate(item.created_at)}</strong></span><span>Last updated <strong>{niceDate(item.updated_at)}</strong></span></div>{item.id&&['admin','owner'].includes(role)&&<button className="archive-button" onClick={()=>onArchive(item)}><Archive/>Archive content</button>}</aside></div>
  </div>;
}

function SettingsView({token,demo,role,notice}:{token:string;demo:boolean;role:StaffRole;notice:(v:string)=>void}){
  const [staff,setStaff]=useState<StaffMember[]>(demo?[{id:'demo',email:'editor@heyheyy.com',full_name:'Aarav Sharma',role:'owner'}]:[]); const [audit,setAudit]=useState<AuditEntry[]>([]); const [email,setEmail]=useState(''); const [newRole,setNewRole]=useState<StaffRole>('editor'); const [busy,setBusy]=useState(false);
  useEffect(()=>{if(!demo&&['admin','owner'].includes(role)){Promise.all([cmsApi.staff(token),cmsApi.audit(token)]).then(([s,a])=>{setStaff(s);setAudit(a)}).catch(e=>notice(e.message));}},[token,demo,role]);
  if(!['admin','owner'].includes(role))return <div className="page-body"><section className="panel denied"><ShieldCheck/><h2>Admin access required</h2><p>Your role can edit content but cannot manage CMS access.</p></section></div>;
  async function add(){if(!email.trim())return;setBusy(true);try{const saved=demo?{id:`demo-${Date.now()}`,email,full_name:email.split('@')[0],role:newRole}:await cmsApi.saveStaff(token,email,newRole);setStaff(old=>[saved,...old.filter(x=>x.id!==saved.id)]);setEmail('');notice('Staff access saved.');}catch(e){notice(e instanceof Error?e.message:'Could not save staff.')}finally{setBusy(false)}}
  async function remove(member:StaffMember){if(demo){setStaff(old=>old.filter(x=>x.id!==member.id));return}try{await cmsApi.removeStaff(token,member.id);setStaff(old=>old.filter(x=>x.id!==member.id));notice('Staff access removed.')}catch(e){notice(e instanceof Error?e.message:'Could not remove staff.')}}
  return <div className="page-body settings-grid"><section className="panel"><div className="panel-head"><div><h3>CMS team</h3><p>Access here is separate from customer workspaces.</p></div><Users/></div><div className="invite-row"><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Existing HeyHeyy account email"/><select value={newRole} onChange={e=>setNewRole(e.target.value as StaffRole)}><option value="editor">Editor</option><option value="reviewer">Reviewer</option><option value="publisher">Publisher</option><option value="admin">Admin</option>{role==='owner'&&<option value="owner">Owner</option>}</select><button className="primary" disabled={busy} onClick={add}><Plus/>Add</button></div><div className="staff-list">{staff.map(member=><article key={member.id}><span className="avatar">{initials(member.full_name)}</span><span><strong>{member.full_name}</strong><small>{member.email}</small></span><em>{member.role}</em>{member.role!=='owner'&&<button onClick={()=>remove(member)} aria-label={`Remove ${member.full_name}`}><Trash2/></button>}</article>)}</div></section><section className="panel"><div className="panel-head"><div><h3>Activity log</h3><p>The latest protected CMS actions.</p></div><ShieldCheck/></div><div className="audit-list">{audit.length?audit.map(entry=><article key={entry.id}><i/><span><strong>{entry.action.replaceAll('_',' ')}</strong><small>{entry.actor_name}{entry.content_title?` · ${entry.content_title}`:''}</small></span><time>{niceDate(entry.created_at)}</time></article>):<div className="empty"><ShieldCheck/><strong>No activity yet</strong><p>CMS actions will be recorded here.</p></div>}</div></section></div>
}

const operationResources=[['customers','Customers',Users],['companies','Companies',Building2],['cards','Cards',IdCard],['contacts','Contacts',ContactRound],['events','Events',CalendarDays],['billing','Billing',CreditCard],['inbox','Inbox',Inbox]] as const;
function OperationsView({token,demo,role,notice}:{token:string;demo:boolean;role:StaffRole;notice:(v:string)=>void}){
  const demoOverview={customers:248,companies:73,cards:612,active_cards:587,contacts:1840,events:29,registrations:3124,paid_accounts:58,inquiries:41};
  const [overview,setOverview]=useState<Record<string,number>>(demoOverview);const [resource,setResource]=useState('customers');const [rows,setRows]=useState<Record<string,unknown>[]>([]);const [query,setQuery]=useState('');const [busy,setBusy]=useState(false);
  const demoRows:Record<string,Record<string,unknown>[]>={customers:[{id:'u1',full_name:'Maya Patel',email:'maya@example.com',workspace_count:2,created_at:now,last_login_at:now}],companies:[{id:'w1',name:'Northstar Labs',owner_email:'maya@example.com',card_count:18,member_count:14,subscription_plan:'team',subscription_status:'active'}],cards:[{id:'c1',name:'Maya Patel',slug:'maya-patel',company:'Northstar Labs',is_active:true,updated_at:now}],contacts:[{id:1,contact_name:'Jordan Lee',contact_email:'jordan@example.com',contact_company:'Arc Studio',status:'qualified',company:'Northstar Labs'}],events:[{id:'e1',title:'Future of Identity',company:'Northstar Labs',registrations:248,is_public:true,start_at:now}],billing:[{workspace_id:'w1',company:'Northstar Labs',plan:'team',status:'active',billing_interval:'year',seat_limit:25,stripe_configured:true}],inbox:[{id:'i1',name:'Sam Rivera',email:'sam@example.com',company:'Rivera & Co',subject:'Enterprise demo',created_at:now}]};
  async function load(next=resource,search=query){setBusy(true);try{if(demo){setRows((demoRows[next]||[]).filter(row=>JSON.stringify(row).toLowerCase().includes(search.toLowerCase())))}else{setRows(await cmsApi.operationsList(token,next,search))}}catch(e){notice(e instanceof Error?e.message:'Could not load operations data.')}finally{setBusy(false)}}
  useEffect(()=>{if(role==='owner'){if(!demo)cmsApi.operationsOverview(token).then(setOverview).catch(e=>notice(e.message));void load(resource,'')}},[token,demo,role]);
  if(role!=='owner')return <div className="page-body"><section className="panel denied"><ShieldCheck/><h2>Owner access required</h2><p>Customer and billing operations contain sensitive business data.</p></section></div>;
  const labels:Record<string,string>={customers:'Customers',companies:'Companies',cards:'Digital cards',contacts:'Captured contacts',events:'Events',billing:'Subscriptions',inbox:'Website inquiries'};
  const preferred:Record<string,string[]>={customers:['full_name','email','workspace_count','last_login_at'],companies:['name','owner_email','card_count','member_count','subscription_plan','subscription_status'],cards:['name','slug','company','is_active','updated_at'],contacts:['contact_name','contact_email','contact_company','status','company'],events:['title','company','registrations','is_public','start_at'],billing:['company','owner_email','plan','status','billing_interval','seat_limit','current_period_end'],inbox:['name','email','company','subject','created_at']};
  async function action(name:string,id:string){if(!window.confirm('Apply this protected operational action?'))return;setBusy(true);try{if(!demo)await cmsApi.operationsAction(token,name,id);notice('Operation completed and added to the audit log.');await load()}catch(e){notice(e instanceof Error?e.message:'Operation failed.')}finally{setBusy(false)}}
  return <div className="page-body operations"><section className="ops-metrics">{[['customers','Customers'],['companies','Companies'],['active_cards','Active cards'],['contacts','Contacts'],['paid_accounts','Paid accounts'],['inquiries','Inquiries']].map(([key,label])=><article key={key}><small>{label}</small><strong>{(overview[key]||0).toLocaleString()}</strong></article>)}</section><div className="ops-layout"><aside className="ops-nav">{operationResources.map(([id,label,Icon])=><button key={id} className={resource===id?'active':''} onClick={()=>{setResource(id);setQuery('');void load(id,'')}}><Icon/>{label}</button>)}</aside><section className="panel ops-table"><div className="panel-head"><div><h3>{labels[resource]}</h3><p>Owner-only operational view. Every access is audited.</p></div><label className="search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void load(resource,query)}} placeholder="Search records"/></label></div>{busy?<div className="empty"><LoaderCircle className="spin"/><strong>Loading records</strong></div>:<div className="table-wrap"><table><thead><tr>{(preferred[resource]||[]).map(key=><th key={key}>{key.replaceAll('_',' ')}</th>)}{['cards','events','customers'].includes(resource)&&<th>Action</th>}</tr></thead><tbody>{rows.map((row,index)=><tr key={String(row.id||row.workspace_id||index)}>{(preferred[resource]||[]).map(key=><td key={key}>{typeof row[key]==='boolean'?(row[key]?'Yes':'No'):key.endsWith('_at')&&row[key]?niceDate(String(row[key])):String(row[key]??'—')}</td>)}{resource==='cards'&&<td><button className="table-action" onClick={()=>action(row.is_active?'deactivate_card':'activate_card',String(row.id))}>{row.is_active?'Deactivate':'Activate'}</button></td>}{resource==='events'&&<td><button className="table-action" onClick={()=>action(row.is_public?'hide_event':'show_event',String(row.id))}>{row.is_public?'Hide':'Show'}</button></td>}{resource==='customers'&&<td><button className="table-action" onClick={()=>action('unlock_account',String(row.id))}>Unlock</button></td>}</tr>)}</tbody></table>{!rows.length&&<div className="empty"><Search/><strong>No matching records</strong></div>}</div>}</section></div></div>
}

export default function App(){
  const [session,setSession]=useState<CmsSession|null>(()=>loadSession()); const [staff,setStaff]=useState<CmsStaff|null>(null); const [demo,setDemo]=useState(false);
  const [loading,setLoading]=useState(Boolean(session)); const [sidebar,setSidebar]=useState(false); const [view,setView]=useState<CmsView>('dashboard');
  const [items,setItems]=useState<ContentItem[]>([]); const [editing,setEditing]=useState<ContentItem|null>(null); const [revisions,setRevisions]=useState<Revision[]>([]); const [staffOptions,setStaffOptions]=useState<StaffMember[]>([]); const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
  useEffect(()=>{if(!session)return;restore(session).then(value=>{setStaff(value);return cmsApi.list(session.token)}).then(setItems).catch(()=>{setSession(null);setStaff(null);}).finally(()=>setLoading(false));},[]);
  const dashboard=useMemo<DashboardData>(()=>({total:items.filter(i=>i.status!=='archived').length,drafts:items.filter(i=>i.status==='draft').length,review:items.filter(i=>i.status==='review').length,scheduled:items.filter(i=>i.status==='scheduled').length,published:items.filter(i=>i.status==='published').length,recent:[...items].sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,5)}),[items]);
  function enterDemo(){setDemo(true);setItems(demoItems);setStaff({id:'demo',email:'editor@heyheyy.com',full_name:'Aarav Sharma',role:'owner'});}
  async function save(item:ContentItem){setBusy(true);try{let saved:ContentItem;if(demo){saved={...item,id:item.id||`demo-${Date.now()}`,updated_at:new Date().toISOString(),published_at:item.status==='published'?(item.published_at||new Date().toISOString()):item.published_at};}else{saved=await cmsApi.save(session!.token,item);}setItems(old=>[saved,...old.filter(i=>i.id!==saved.id)]);setEditing(null);setNotice(`${saved.title||'Content'} saved.`);setTimeout(()=>setNotice(''),3000);}catch(e){setNotice(e instanceof Error?e.message:'Could not save content.');}finally{setBusy(false);}}
  async function archive(item:ContentItem){setBusy(true);try{const saved=demo?{...item,status:'archived' as const,updated_at:new Date().toISOString()}:await cmsApi.archive(session!.token,item.id);setItems(old=>old.map(i=>i.id===saved.id?saved:i));setEditing(null);setNotice('Content archived.');}catch(e){setNotice(e instanceof Error?e.message:'Could not archive content.');}finally{setBusy(false);}}
  function openItem(item:ContentItem){setEditing(item);setRevisions([]);if(demo){setStaffOptions([{id:'demo-editor',email:'editor@heyheyy.com',full_name:'Demo Editor',role:'editor'}]);return}if(item.id)cmsApi.revisions(session!.token,item.id).then(setRevisions).catch(()=>{});if(staff&&['admin','owner'].includes(staff.role))cmsApi.staff(session!.token).then(setStaffOptions).catch(()=>{});}
  async function restoreRevision(revision:Revision){if(demo){setEditing({...revision.snapshot,status:'draft'});return}setBusy(true);try{const saved=await cmsApi.restoreRevision(session!.token,revision.id);setItems(old=>[saved,...old.filter(x=>x.id!==saved.id)]);setEditing(saved);setNotice('Revision restored as a draft.')}catch(e){setNotice(e instanceof Error?e.message:'Could not restore revision.')}finally{setBusy(false)}}
  async function upload(file:File){if(demo)return URL.createObjectURL(file);setBusy(true);try{const result=await cmsApi.upload(session!.token,file);setNotice('File uploaded.');return result.url}finally{setBusy(false)}}
  async function logout(){if(!demo)await signOut(session);setDemo(false);setSession(null);setStaff(null);setItems([]);}
  if(loading)return <div className="app-loader"><img className="brand-logo" src={brandLogoUrl} alt="HeyHeyy"/><LoaderCircle className="spin"/></div>;
  if(!staff)return <Login onDemo={enterDemo} onAuthenticated={(s,u)=>{setSession(s);setStaff(u);setLoading(true);cmsApi.list(s.token).then(setItems).finally(()=>setLoading(false));}}/>;
  if(editing)return <><Editor initial={editing} onBack={()=>setEditing(null)} onSave={save} onArchive={archive} onRestore={restoreRevision} onUpload={upload} revisions={revisions} busy={busy} role={staff.role} staffOptions={staffOptions}/>{notice&&<div className="toast">{notice}</div>}</>;
  const contentView=(['post','page','faq','pricing','navigation','media'] as string[]).includes(view); const title=view==='dashboard'?'Editorial overview':view==='settings'?'CMS settings':navigation.find(n=>n.id===view)?.label||'CMS';
  const showNotice=(value:string)=>{setNotice(value);setTimeout(()=>setNotice(''),3500)};
  return <div className="app-shell"><Sidebar view={view} setView={setView} open={sidebar} close={()=>setSidebar(false)} staff={staff} demo={demo} logout={logout}/><main className="main-shell"><Header title={title} onMenu={()=>setSidebar(true)} action={contentView?()=>setEditing(newItem(view as ContentType)):undefined}/>{view==='dashboard'?<Dashboard data={dashboard} items={items} onOpen={openItem} onCreate={()=>setEditing(newItem('post'))} onView={setView}/>:view==='operations'?<OperationsView token={session?.token||''} demo={demo} role={staff.role} notice={showNotice}/>:view==='settings'?<SettingsView token={session?.token||''} demo={demo} role={staff.role} notice={showNotice}/>:<Library type={view as ContentType} items={items} onOpen={openItem} onCreate={()=>setEditing(newItem(view as ContentType))}/>}</main>{notice&&<div className="toast">{notice}</div>}</div>;
}
