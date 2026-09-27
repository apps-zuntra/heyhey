import { NEW_CARD_TEMPLATES } from '../../utils/card-templates';
import { useState } from 'react';
import { Employee, CompanySettings, CardTemplateId } from '../../types';
import { PublicCard } from '../card/PublicCard';
import { BusinessCardEditorModal } from '../admin/creation/BusinessCardEditorModal';
import { EventPassEditorModal } from '../admin/creation/EventPassEditorModal';
import { BannerEditorModal } from '../admin/creation/BannerEditorModal';
import { SignatureBannerEditorModal } from '../admin/creation/SignatureBannerEditorModal';
const company: CompanySettings = {id:'sample',company_name:'FORM & FIELD',logo_url:'',website:'',primary_color:'#355c48',secondary_color:'#d8e3cf',default_bio:''};
const sample: Employee = {id:'sample',employee_id:'sample',full_name:'Alex Morgan',slug:'sample-alex-morgan',job_title:'Design director & creative partner',department_id:'',bio:'I help ambitious teams turn complex ideas into thoughtful brands and digital experiences. Always curious about what we could make together.',email:'alex@example.com',phone:'',linkedin_url:'',website_url:'',whatsapp_number:'',profile_photo_url:'',location:'London, United Kingdom',is_active:true,created_at:'',updated_at:'',card_template:'minimal',card_type:'business',event_details:{event_name:'Form / Future 2026',pass_role:'Keynote speaker',event_dates:'October 14–16, 2026',venue:'The Design Hall, London'},product_details:{item_name:'The Courtyard House',tagline:'A quieter way to live.',price_label:'Price on request',highlights:['4 bedrooms','Private courtyard','285 m²','Natural materials']},creator_details:{creator_badge:'Independent designer',featured_project_title:'New perspectives — identity collection'}};
const templates: {id:CardTemplateId;label:string;description:string}[] = [...NEW_CARD_TEMPLATES.map(t=>({id:t.id,label:t.name,description:t.tagline})),{id:'minimal',label:'Essential',description:'Your next connection starts here.'},{id:'executive',label:'Editorial',description:'A considered first impression.'},{id:'banner',label:'Cover story',description:'Put your brand in the picture.'},{id:'event_pass',label:'Event profile',description:'Make the introduction memorable.'},{id:'showcase',label:'Showcase',description:'Give your work room to speak.'},{id:'creator',label:'Creator',description:'An identity as individual as you.'},{id:'consultant',label:'Consultant',description:'Expertise, clearly expressed.'},{id:'local_business',label:'Local business',description:'Help your community find you.'},{id:'agency',label:'Agency',description:'One team. A distinctive presence.'}];
export function DesignStudio() {
  const initial = new URLSearchParams(window.location.search).get('template');
  const [template,setTemplate] = useState<CardTemplateId>(templates.find(t=>t.id===initial)?.id || 'minimal');
  const [person,setPerson] = useState(sample);
  const [modal,setModal] = useState('');
  const isEvent = template === 'event_pass';
  const employee: Employee = {...person,card_template:template,card_type:isEvent ? 'event_pass' : template==='creator' ? 'creator' : template==='showcase' ? 'product_showcase':'business',event_details:isEvent?person.event_details:undefined,product_details:template==='showcase'?person.product_details:undefined,creator_details:template==='creator'?person.creator_details:undefined};
  const save = async (data:Partial<Employee>)=>{setPerson(previous=>({...previous,...data}));if(data.card_template)setTemplate(data.card_template);setModal('');};
  return <main className="min-h-screen bg-[#f4f3ee] text-[#192d24]">
    <nav className="px-6 sm:px-12 py-5 border-b border-black/10 flex justify-between items-center"><a href="/" className="text-2xl font-bold tracking-tighter">zuntra↗</a><a href="/signup" className="btn btn-primary">Create your own</a></nav>
    <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 p-6 sm:p-12">
      <section><p className="text-xs uppercase tracking-[.2em] mb-5">THE IDENTITY STUDIO</p><h1 className="text-5xl sm:text-6xl tracking-tighter leading-[1.04] mb-5">A better way<br/>to be remembered.</h1><p className="text-base leading-relaxed text-[#657167] max-w-md mb-7">Explore the same designs and editors used in your workspace. Every layout keeps your identity at the center.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-8">{templates.map(t=><button key={t.id} aria-pressed={template===t.id} onClick={()=>setTemplate(t.id)} className={`rounded-xl text-left p-3 border text-sm ${template===t.id?'bg-[#192d24] text-white border-[#192d24]':'border-black/15 bg-white hover:border-black/40'}`}>{t.label}</button>)}</div>
        <div className="border-t border-black/15 pt-6"><h2 className="text-xl mb-3">Make it yours</h2><div className="flex flex-wrap gap-2"><button className="btn btn-primary" onClick={()=>setModal('card')}>Edit {isEvent?'event profile':'card'}</button><button className="btn btn-secondary" onClick={()=>setModal('signature')}>Email signature</button><button className="btn btn-secondary" onClick={()=>setModal('banner')}>Brand backgrounds</button></div><p className="text-xs leading-relaxed text-[#657167] mt-5">Sample preview. Edits stay in this page until you leave; no account or live records are changed. To publish a working card link, create a card in your workspace.</p></div>
      </section>
      <section aria-label="Live design preview" className="min-w-0"><p className="text-xs text-center mb-4 tracking-widest uppercase">{templates.find(t=>t.id===template)?.description}</p><div className="max-w-[420px] mx-auto rounded-[30px] shadow-2xl overflow-hidden border border-black/10"><PublicCard slug={employee.slug} isPreview previewEmployee={employee} previewCompany={company}/></div></section>
    </div>
    {modal==='card' && (isEvent ? <EventPassEditorModal isOpen onClose={()=>setModal('')} onSave={save} employee={employee} departments={[]} company={company}/> : <BusinessCardEditorModal isOpen onClose={()=>setModal('')} onSave={save} employee={employee} departments={[]} company={company}/>)}
    {modal==='signature' && <SignatureBannerEditorModal isOpen onClose={()=>setModal('')} employees={[employee]} company={company}/>}
    {modal==='banner' && <BannerEditorModal isOpen onClose={()=>setModal('')} employees={[employee]} company={company}/>}
  </main>;
}
