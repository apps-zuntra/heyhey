import React from 'react';
import QRCode from 'qrcode';
import { Check, Download, Mail, Phone, Shield, Users } from 'lucide-react';

/**
 * Marketing dashboard visuals, designed for the size they are actually shown at (about 620px wide).
 * Rules: one headline idea, at most four content blocks, nothing under 13px, no fake window chrome.
 * Captured by scripts/capture-marketing-visuals.mjs at 640x440.
 */
export const DASH_W = 640;
export const DASH_H = 440;

const INK = '#12141b';
const MUTED = '#5b6270';
const LINE = '#e3e7ef';
const BLUE = '#395afa';
const GREEN = '#0e8f5b';

const photo = (name: string) => `/marketing/assets/${name}.jpg`;

function Frame({ id, title, badge, children }: { id: string; title: string; badge?: string; children: React.ReactNode }) {
  return (
    <div id={id} style={{ width: DASH_W, height: DASH_H, background: '#fff', color: INK, fontFamily: '"DM Sans", system-ui, sans-serif', display: 'flex', flexDirection: 'column', padding: 28, gap: 18, boxSizing: 'border-box', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</div>
        {badge && <div style={{ fontSize: 14, fontWeight: 600, color: GREEN, background: '#e7f7ef', padding: '6px 12px', borderRadius: 999, whiteSpace: 'nowrap' }}>{badge}</div>}
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value, note, color = INK }: { label: string; value: string; note?: string; color?: string }) {
  return (
    <div style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 16, padding: '14px 16px', background: '#f8f9fc', minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
      <div style={{ fontSize: 34, fontWeight: 800, color, letterSpacing: '-0.03em', lineHeight: 1.15, marginTop: 4 }}>{value}</div>
      {note && <div style={{ fontSize: 14, color: MUTED, marginTop: 2 }}>{note}</div>}
    </div>
  );
}

function Row({ img, name, sub, chip, chipTone = 'green' }: { img?: string; name: string; sub: string; chip: string; chipTone?: 'green' | 'blue' | 'amber' }) {
  const tones = { green: ['#e7f7ef', GREEN], blue: ['#e8edff', BLUE], amber: ['#fff1e0', '#b45309'] } as const;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 14px', border: `1px solid ${LINE}`, borderRadius: 16 }}>
      {img && <img src={photo(img)} alt="" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.2 }}>{name}</div>
        <div style={{ fontSize: 14, color: MUTED, lineHeight: 1.3 }}>{sub}</div>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, background: tones[chipTone][0], color: tones[chipTone][1], padding: '6px 12px', borderRadius: 999, whiteSpace: 'nowrap' }}>{chip}</div>
    </div>
  );
}

const Stats = ({ children }: { children: React.ReactNode }) => <div style={{ display: 'flex', gap: 12 }}>{children}</div>;
const List = ({ children }: { children: React.ReactNode }) => <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>;

export const DashSmallBusiness = () => (
  <Frame id="dash-small-business" title="Apex Studio · Team cards" badge="6 of 10 cards live">
    <Stats>
      <Stat label="Active cards" value="6" note="Flat team plan" />
      <Stat label="Leads" value="284" note="+38% this month" color={BLUE} />
      <Stat label="On brand" value="100%" note="Locked palette" color={GREEN} />
    </Stats>
    <List>
      <Row img="marcus" name="Arthur Pendelton" sub="Principal Architect" chip="NFC active" />
      <Row img="elena" name="Claire Dubois" sub="Design Director" chip="QR ready" chipTone="blue" />
      <Row img="david" name="Liam Zhang" sub="Project Manager" chip="NFC active" />
    </List>
  </Frame>
);

export const DashTeams = () => (
  <Frame id="dash-teams" title="Meridian Labs · 24 cards" badge="Brand locked">
    <Stats>
      <Stat label="Cards live" value="24/25" note="96% adoption" />
      <Stat label="Views" value="48.9k" note="+34% vs last month" color={BLUE} />
      <Stat label="Leads" value="1,420" note="Synced to CRM" color={GREEN} />
    </Stats>
    <List>
      <Row img="elena-b" name="Elena Brooks" sub="Head of Product" chip="1,482 views" chipTone="blue" />
      <Row img="marcus" name="Marcus Vance" sub="Brand Architect" chip="2,612 views" chipTone="blue" />
      <Row img="sophie" name="Sophie Laurent" sub="VP Growth" chip="Top performer" />
    </List>
  </Frame>
);

export const DashEnterprise = () => (
  <Frame id="dash-enterprise" title="ACME Global · 2,400 seats" badge="SOC 2 & GDPR">
    <List>
      {[
        [<Users key="u" size={22} />, 'Okta & Azure AD connected', 'Seats sync automatically (SCIM 2.0)'],
        [<Shield key="s" size={22} />, 'Brand and privacy locked', 'Applies to all 2,400 cards'],
        [<Check key="c" size={22} />, '18 reps onboarded today', 'Provisioned from Okta at 10:42 AM'],
      ].map(([icon, head, sub], i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 18px', border: `1px solid ${LINE}`, borderRadius: 16, background: '#f8f9fc' }}>
          <div style={{ width: 46, height: 46, borderRadius: 14, background: '#e8edff', color: BLUE, display: 'grid', placeItems: 'center', flex: 'none' }}>{icon as React.ReactNode}</div>
          <div>
            <div style={{ fontSize: 19, fontWeight: 700 }}>{head as string}</div>
            <div style={{ fontSize: 15, color: MUTED }}>{sub as string}</div>
          </div>
        </div>
      ))}
    </List>
  </Frame>
);

export const DashSalesTeams = () => (
  <Frame id="dash-sales" title="Field sales · Disrupt 2026" badge="Salesforce synced">
    <Stats>
      <Stat label="Leads captured" value="184" note="+42% vs goal" />
      <Stat label="Pipeline" value="$1.85M" note="Tracked per rep" color={BLUE} />
    </Stats>
    <List>
      <Row name="Elena Rostova · VP Product" sub="Tapped NFC card · 4 min ago" chip="Synced" />
      <Row name="David Chen · VP Engineering" sub="Scanned QR badge · 18 min ago" chip="Synced" />
      <Row name="Marcus Vance · Chief Architect" sub="Saved vCard · 35 min ago" chip="Meeting booked" chipTone="blue" />
    </List>
  </Frame>
);

export const DashRecruiters = () => (
  <Frame id="dash-recruiters" title="Career fair · Candidates" badge="12 saved today">
    <div style={{ display: 'flex', gap: 16, border: `1px solid ${LINE}`, borderRadius: 18, padding: 18, background: '#f8f9fc' }}>
      <img src={photo('sophie')} alt="" style={{ width: 84, height: 84, borderRadius: 18, objectFit: 'cover' }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 22, fontWeight: 800 }}>Sophie Laurent</div>
        <div style={{ fontSize: 16, color: MUTED }}>Senior Product Designer · Paris</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          {['Design systems', 'Figma', 'Research'].map(t => <span key={t} style={{ fontSize: 14, fontWeight: 600, background: '#e8edff', color: BLUE, padding: '5px 12px', borderRadius: 999 }}>{t}</span>)}
        </div>
      </div>
    </div>
    <div style={{ border: `1px solid ${LINE}`, borderRadius: 18, padding: '14px 18px' }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Your note</div>
      <div style={{ fontSize: 17, marginTop: 4 }}>Strong portfolio. Follow up Monday about the design lead role.</div>
    </div>
    <div style={{ display: 'flex', gap: 12 }}>
      <div style={{ flex: 1, background: INK, color: '#fff', textAlign: 'center', borderRadius: 14, padding: '13px 0', fontSize: 17, fontWeight: 700 }}>Save candidate</div>
      <div style={{ flex: 1, border: `1px solid ${LINE}`, textAlign: 'center', borderRadius: 14, padding: '13px 0', fontSize: 17, fontWeight: 700 }}>Book interview</div>
    </div>
  </Frame>
);

export const DashAnalytics = () => (
  <Frame id="dash-analytics" title="Card activity" badge="Last 30 days">
    <Stats>
      <Stat label="Views" value="18.4k" note="+34%" />
      <Stat label="QR scans" value="8.9k" note="+22%" color={BLUE} />
      <Stat label="Saves" value="4.7k" note="+41%" color={GREEN} />
    </Stats>
    <div style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 18, padding: '14px 18px 8px', background: '#f8f9fc', display: 'flex', flexDirection: 'column' }}>
      <div style={{ fontSize: 15, fontWeight: 700 }}>Scans and saves per day</div>
      <svg viewBox="0 0 560 170" style={{ width: '100%', flex: 1 }} preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 150 C60 140 100 135 150 138 S230 128 280 100 S360 40 420 50 S500 70 560 30 V170 H0Z" fill="#395afa" opacity=".14" />
        <path d="M0 150 C60 140 100 135 150 138 S230 128 280 100 S360 40 420 50 S500 70 560 30" fill="none" stroke="#395afa" strokeWidth="4" strokeLinecap="round" />
        <path d="M0 160 C60 152 100 150 150 152 S230 144 280 122 S360 80 420 88 S500 100 560 66" fill="none" stroke="#7fc21b" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
  </Frame>
);

export const DashContacts = () => (
  <Frame id="dash-contacts" title="Contacts · 1,284" badge="Synced">
    <div style={{ border: `1px solid ${LINE}`, borderRadius: 14, padding: '12px 16px', fontSize: 16, color: MUTED, background: '#f8f9fc' }}>Search name, company or tag</div>
    <List>
      <Row img="david" name="David Chen" sub="Nova Robotics · Met at Disrupt" chip="Warm lead" chipTone="amber" />
      <Row img="elena" name="Elena Rostova" sub="Horizon Tech · Card exchange" chip="Customer" />
      <Row img="james" name="James Okafor" sub="Vector Labs · QR scan" chip="New" chipTone="blue" />
      <Row img="sophie" name="Sophie Laurent" sub="Studio Nord · NFC tap" chip="Customer" />
    </List>
  </Frame>
);

export const DashLeadCapture = () => (
  <Frame id="dash-lead" title="Two-way exchange">
    <div style={{ display: 'flex', gap: 16, alignItems: 'stretch', flex: 1 }}>
      <div style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 18, padding: 18, background: '#f8f9fc', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.04em' }}>They share</div>
        {[['Name', 'David Chen'], ['Email', 'david@nova.io'], ['Note', 'Demo next week']].map(([k, v]) => (
          <div key={k} style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, padding: '9px 12px' }}>
            <div style={{ fontSize: 12, color: MUTED }}>{k}</div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{v}</div>
          </div>
        ))}
        <div style={{ marginTop: 'auto', background: INK, color: '#fff', borderRadius: 12, padding: '11px 0', textAlign: 'center', fontSize: 16, fontWeight: 700 }}>Exchange details</div>
      </div>
      <div style={{ alignSelf: 'center', fontSize: 30, color: BLUE }}>→</div>
      <div style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 18, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.04em' }}>You get</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src={photo('david')} alt="" style={{ width: 52, height: 52, borderRadius: 14, objectFit: 'cover' }} />
          <div><div style={{ fontSize: 19, fontWeight: 800 }}>David Chen</div><div style={{ fontSize: 15, color: MUTED }}>New lead · just now</div></div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}><Mail size={18} /> david@nova.io</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}><Phone size={18} /> +1 415 555 0182</div>
        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8, color: GREEN, fontSize: 16, fontWeight: 700 }}><Download size={18} /> Saved to your contacts</div>
      </div>
    </div>
  </Frame>
);

export const DashQr = () => (
  <div id="dash-qr" style={{ width: DASH_W, height: DASH_H, background: 'linear-gradient(135deg,#eaf6ff,#f0fdb3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"DM Sans", system-ui, sans-serif', color: '#fff', boxSizing: 'border-box' }}>
    <div style={{ width: 330, background: INK, borderRadius: 32, padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, boxShadow: '0 30px 60px -20px rgba(18,20,27,.45)' }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: 16 }}>
        <RealQr text="https://heyheyy.me/arjun" size={190} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', background: 'rgba(255,255,255,.1)', borderRadius: 16, padding: '10px 14px' }}>
        <img src={photo('arjun-mehta')} alt="" style={{ width: 46, height: 46, borderRadius: 12, objectFit: 'cover' }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Arjun Mehta</div>
          <div style={{ fontSize: 14, color: '#cbd5e1' }}>heyheyy.me/arjun</div>
        </div>
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.08em', color: '#d6f279' }}>SCAN TO SAVE CONTACT</div>
    </div>
  </div>
);

/** A scannable QR drawn from the same library the product uses, so the mockup matches the real thing. */
function RealQr({ text, size }: { text: string; size: number }) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={INK} />);
  return <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" aria-label="QR code">{cells}</svg>;
}
