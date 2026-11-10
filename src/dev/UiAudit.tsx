import '../components/admin/touch-targets.css';
import { WorkspaceHome } from '../components/admin/WorkspaceHome';
import { PeopleView } from '../components/admin/PeopleView';
import { CardOverview } from '../components/admin/CardOverview';
import { ContactDetail } from '../components/admin/ContactDetail';
/** Development-only visual fixture. No account access and no backend writes. */
import { useState } from 'react';
import { OverviewView } from '../components/admin/OverviewView';
import { EmployeesView } from '../components/admin/EmployeesView';
import { LeadsView } from '../components/admin/LeadsView';
import { CampaignsView } from '../components/admin/CampaignsView';
import { IntegrationsView } from '../components/admin/IntegrationsView';
import { ExchangeDetailsModal } from '../components/card/modals/ExchangeDetailsModal';
import { resolveTheme } from '../utils/themes';
import { DepartmentsView } from '../components/admin/DepartmentsView';
import { EventsView } from '../components/events/EventsView';
import { AssetsHubView } from '../components/admin/AssetsHubView';
import { AnalyticsView } from '../components/admin/AnalyticsView';
import { CardSettingsView } from '../components/admin/CardSettingsView';
import { EnterpriseGovernanceView } from '../components/admin/EnterpriseGovernanceView';
import { BillingView } from '../components/admin/BillingView';
import { CompanySettingsView } from '../components/admin/CompanySettingsView';
import { CreateEventModal } from '../components/events/CreateEventModal';
import { EventDetailModal } from '../components/events/EventDetailModal';
import { WidgetEditorModal } from '../components/admin/creation/WidgetEditorModal';
import { BusinessCardEditorModal } from '../components/admin/creation/BusinessCardEditorModal';
import { EventPassEditorModal } from '../components/admin/creation/EventPassEditorModal';
import { SignatureBannerEditorModal } from '../components/admin/creation/SignatureBannerEditorModal';
import { BannerEditorModal } from '../components/admin/creation/BannerEditorModal';
import { PublicEventRegistration } from '../components/events/PublicEventRegistration';
import { INITIAL_ANALYTICS, INITIAL_COMPANY_SETTINGS } from '../lib/store-core';
import { Employee, EventItem, Organization, Department, LeadContact } from '../types';
const company={...INITIAL_COMPANY_SETTINGS,company_name:'Sample Workspace',primary_color:'#355c48'};
const employee: Employee={id:'fixture',employee_id:'A001',full_name:'Alex Morgan',slug:'sample-alex',profile_photo_url:'',job_title:'Design director',department_id:'design',bio:'A sample profile used for local visual review.',email:'alex@example.com',phone:'',linkedin_url:'',website_url:'',whatsapp_number:'',location:'London',is_active:true,created_at:'2026-09-01',updated_at:'2026-09-01'};
const event: EventItem={id:'fixture-event',name:'Design Futures Conference',slug:'fixture-event',date:'2026-10-14',venue:'The Design Hall, London',description:'An event for thoughtful conversations and new connections.',ticket_types:[{id:'attendee',name:'Attendee'}],created_at:'2026-09-01'};
const department: Department={id:'design',name:'Design & Brand Experience',created_at:'2026-09-01'};
const lead: LeadContact={id:'lead',employee_id:'fixture',employee_name:'Alex Morgan',name:'Morgan Taylor',email:'morgan@example.com',phone:'',company:'Independent studio',note:'Interested in discussing a future collaboration.',created_at:'2026-09-01'};
const org: Organization={id:'fixture',name:company.company_name,slug:'fixture',logo_url:'',website:'',primary_color:'#355c48',secondary_color:'#ffffff',plan_tier:'starter',created_at:'2026-09-01'};
const noop=()=>{}; const save=async()=>{};
const loadAnalytics=async()=>({...INITIAL_ANALYTICS,totalViews:120,eventsByDate:[{date:'2026-09-24',views:30,interactions:8},{date:'2026-09-25',views:40,interactions:16},{date:'2026-09-26',views:50,interactions:20}]});
const policyStore={getCardPolicy:async()=>({indexable:true,allowPublicQrDownload:true,showDirectCall:true,showWhatsApp:true}),saveCardPolicy:async()=>{}};
const pages=['home','people','card-detail','contact-detail','overview','employees','leads','campaigns','integrations','lead-form','events','assets','departments','settings','analytics','enterprise','billing','branding','registration'];
export default function UiAudit(){
 const [page,setPage]=useState(new URLSearchParams(location.search).get('page') || 'home');
 const [empty,setEmpty]=useState(false);const [modal,setModal]=useState('');
 const employees=empty?[]:[employee], departments=empty?[]:[department];
 const actions={onOpenBusinessCard:()=>setModal('card'),onOpenEventPass:()=>setModal('pass'),onOpenWidget:()=>setModal('widget'),onOpenBanner:()=>setModal('banner'),onOpenSignatureBanner:()=>setModal('signature')};
 return <div className="workspace min-h-screen md:flex">
 <aside className="workspace-sidebar w-full md:w-64 shrink-0 bg-white p-4 border-r border-hairline"><p className="text-sm font-bold mb-2">LOCAL UI REVIEW</p><p className="text-xs mb-3">Fictional data. No backend writes.</p><label className="flex gap-2 mb-4 text-xs"><input type="checkbox" checked={empty} onChange={e=>setEmpty(e.target.checked)}/>Empty states</label><nav className="workspace-nav flex flex-wrap md:flex-col gap-1">{pages.map(p=><button className="btn btn-ghost justify-between" aria-current={page===p?'page':undefined} key={p} onClick={()=>{setPage(p);setModal('');}}>{p}<span className="nav-count rounded-full px-2">{empty?0:1}</span></button>)}</nav></aside>
 <main className="workspace-content min-w-0 flex-1 p-4 sm:p-6 xl:p-8 max-w-7xl">
 {page==='home'&&<WorkspaceHome employees={employees} company={new URLSearchParams(location.search).get('solo')==='1'?{...company,account_mode:'individual'}:company} analytics={INITIAL_ANALYTICS} leads={empty?[]:[lead]} events={empty?[]:[event]} name="Alex Morgan" onNavigate={setPage} onCreate={actions.onOpenBusinessCard} onEdit={actions.onOpenBusinessCard}/>}
 {page==='people'&&<PeopleView employees={employees} departments={departments} onEdit={actions.onOpenBusinessCard} onCreate={actions.onOpenBusinessCard}/>}
 {page==='card-detail'&&<CardOverview card={employee} company={company} onBack={()=>setPage('employees')} onEdit={actions.onOpenBusinessCard} onShare={()=>{}} sharing/>}
 {page==='contact-detail'&&<ContactDetail contact={lead} onBack={()=>setPage('leads')}/>}
 {page==='overview'&&<OverviewView employees={employees} company={company} analytics={INITIAL_ANALYTICS} onNavigate={setPage} onAddBusinessCard={actions.onOpenBusinessCard} onAddEventPass={actions.onOpenEventPass} {...actions}/>}
 {page==='employees'&&<EmployeesView employees={employees} departments={departments} company={company} eventCounts={{}} onAddBusinessCard={actions.onOpenBusinessCard} onAddEventPass={actions.onOpenEventPass} onEditEmployee={()=>setModal('card')} onToggleStatus={save} onDeleteEmployee={save} {...actions}/>}
 {page==='leads'&&<LeadsView employees={employees} leads={empty?[]:[lead,{...lead,id:'lead2',name:'Priya Shah',email:'priya@example.com',campaign_id:'k1',custom_answers:{Budget:'50k+'}}]} campaigns={[{id:'k1',name:'Web Summit 2026',description:'',starts_at:null,ends_at:null,is_active:true,form:{gate:false,fields:[]},hidden_fields:{},archived_at:null,created_at:'2026-01-01',lead_count:1}]} onAssignCampaign={save}/>}
 {page==='campaigns'&&<CampaignsView leads={empty?[]:[{...lead,campaign_id:'k1',custom_answers:{Budget:'10-50k'}}]} employees={employees} canManage onRefresh={save}/>}
 {page==='integrations'&&<IntegrationsView canManage/>}
 {page==='lead-form'&&<ExchangeDetailsModal employee={employee} isOpen onClose={()=>setPage('home')} theme={resolveTheme('ivory')} onSuccess={noop} leadForm={{campaign_id:'k1',campaign_name:'Expo 2026',gate:new URLSearchParams(location.search).get('gate')==='1',fields:[{id:'q1',label:'Budget',type:'choice',required:true,options:['<10k','10-50k','50k+']},{id:'q2',label:'What are you interested in?',type:'text',required:false,options:[]}]}} gate={new URLSearchParams(location.search).get('gate')==='1'}/>}
 {page==='departments'&&<DepartmentsView employees={employees} departments={departments} onCreateDepartment={save} onDeleteDepartment={save}/>}
 {page==='events'&&<EventsView company={company} events={empty?[]:[event]} registrations={[]} onOpenCreateModal={()=>setModal('event')} onSelectEvent={()=>setModal('detail')}/>}
 {page==='assets'&&<AssetsHubView employees={employees} company={company} onOpenWidgetStudio={actions.onOpenWidget} onOpenBannerStudio={actions.onOpenBanner} onOpenSignatureStudio={actions.onOpenSignatureBanner}/>}
 {page==='settings'&&<CardSettingsView policyStore={policyStore}/>}
 {page==='analytics'&&<AnalyticsView employees={employees} loadAnalytics={loadAnalytics}/>}
 {page==='enterprise'&&<EnterpriseGovernanceView company={company} departments={departments} members={[]} currentRole="owner" onInvite={async()=>{}} onChangeRole={async()=>{}} onRemove={noop}/>}
 {page==='billing'&&<BillingView currentOrg={org} employeeCount={employees.length} onRefresh={noop}/>}
 {page==='branding'&&<CompanySettingsView settings={company} onSave={save}/>}
 {page==='registration'&&<PublicEventRegistration events={[event]} eventSlug={event.slug} onRegister={async()=>{throw new Error('Local preview: registration is disabled.');}}/>}
 </main>
 <BusinessCardEditorModal isOpen={modal==='card'} onClose={()=>setModal('')} onSave={save} employee={employee} departments={departments} company={company}/>
 <EventPassEditorModal isOpen={modal==='pass'} onClose={()=>setModal('')} onSave={save} employee={employee} departments={departments} company={company}/>
 <WidgetEditorModal isOpen={modal==='widget'} onClose={()=>setModal('')} employees={employees} company={company}/>
 <SignatureBannerEditorModal isOpen={modal==='signature'} onClose={()=>setModal('')} employees={employees} company={company}/>
 <BannerEditorModal isOpen={modal==='banner'} onClose={()=>setModal('')} employees={employees} company={company}/>
 <CreateEventModal isOpen={modal==='event'} onClose={()=>setModal('')} onCreate={save}/>
 <EventDetailModal isOpen={modal==='detail'} onClose={()=>setModal('')} event={event} registrations={[]} onToggleCheckIn={noop} onAddRegistration={noop}/>
 </div>;
}
