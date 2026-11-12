import { useEffect, useState } from 'react';
import { dataStore } from '../../lib/store';
import { errorMessage } from '../../lib/errors';
import type { EventItem, EventRegistration } from '../../types';
import { PublicEventRegistration } from './PublicEventRegistration';
import { StaffCheckinScanner } from './StaffCheckinScanner';
import Button from '../common/Button';
import { updatePageSEO } from '../../utils/seo';

function LoadState({ loading, error, retry }: { loading: boolean; error: string; retry: () => void }) {
  return <main className="min-h-screen flex flex-col gap-4 items-center justify-center p-6 bg-surface"><p role="status">{loading ? 'Loading event…' : error}</p>{!loading && <Button onClick={retry}>Try again</Button>}<a href="/" className="text-brand-blue">Return home</a></main>;
}
export function PublicEventPage({ slug }: { slug: string }) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { let active = true; setLoading(true); setError('');
    dataStore.getPublicEvent(slug).then(event => { if(active) setEvent(event); }).catch(error=>{ if(active) setError(errorMessage(error)); }).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[slug,attempt]);
  useEffect(() => {
    if (loading) return;
    if (!event) {
      updatePageSEO({
        title: 'Event Not Found — HeyHeyy',
        description: 'This HeyHeyy event is unavailable or the registration link is no longer active.',
        canonicalPath: `/event/${encodeURIComponent(slug)}`,
        noIndex: true,
      });
      return;
    }
    const description = event.description || `Register for ${event.name} at ${event.venue}. View event details and choose your ticket type.`;
    updatePageSEO({
      title: `${event.name} — Event Registration | HeyHeyy`,
      description,
      canonicalPath: `/event/${encodeURIComponent(slug)}`,
      image: event.banner_url,
      imageAlt: `${event.name} event banner`,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: event.name,
        description,
        startDate: event.date,
        location: { '@type': 'Place', name: event.venue },
        image: event.banner_url || undefined,
        url: `${window.location.origin}/event/${encodeURIComponent(slug)}`,
        organizer: { '@type': 'Organization', name: 'HeyHeyy' },
      },
    });
  }, [event, loading, slug]);
  if(loading || error) return <LoadState loading={loading} error={error} retry={()=>setAttempt(a=>a+1)} />;
  return <PublicEventRegistration eventSlug={slug} events={event?[event]:[]} onRegister={data=>dataStore.addEventRegistration(data)} />;
}
export function StaffEventPage({ eventId, onBack }: { eventId: string; onBack: () => void }) {
  const [event,setEvent] = useState<EventItem|null>(null);
  const [registrations,setRegistrations] = useState<EventRegistration[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{let active=true;setLoading(true);setError('');
    Promise.all([dataStore.getStaffEvent(eventId), dataStore.getRegistrationsForEvent(eventId)]).then(([event,regs])=>{if(active){setEvent(event);setRegistrations(regs);}}).catch(error=>{if(active)setError(errorMessage(error));}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[eventId,attempt]);
  if(loading || error) return <LoadState loading={loading} error={error} retry={()=>setAttempt(a=>a+1)} />;
  if(!event) return <LoadState loading={false} error="Event not found or you do not have access to it." retry={()=>setAttempt(a=>a+1)} />;
  return <StaffCheckinScanner eventId={eventId} events={[event]} registrations={registrations} onBackToAdmin={onBack} onCheckIn={async code=>{
    const result=await dataStore.checkIn(eventId,code);
    if(result.reg) setRegistrations(regs=>regs.map(reg=>reg.id===result.reg!.id?result.reg!:reg));
    return result;
  }} />;
}
