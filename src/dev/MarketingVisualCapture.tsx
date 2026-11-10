import React from 'react';
import {
  QrCode,
  Wifi,
  Mail,
  Download,
  Phone,
  Globe,
  Share2,
  Calendar,
  ArrowRight,
  TrendingUp,
  Filter,
  FileSpreadsheet,
  CheckCircle2,
  Award,
  Shield,
  Copy
} from 'lucide-react';

export const VISUAL_ITEMS = [
  { id: 'digital-business-cards', filename: 'digital-business-card.webp', title: 'Digital Business Card', width: 480, height: 740 },
  { id: 'qr-business-cards', filename: 'qr-business-card.webp', title: 'Dynamic QR Business Card', width: 840, height: 560 },
  { id: 'nfc-business-cards', filename: 'nfc-tap.webp', title: 'NFC Smart Card Tap', width: 840, height: 560 },
  { id: 'email-signatures', filename: 'email-signature.webp', title: 'Professional Email Signature', width: 860, height: 560 },
  { id: 'virtual-backgrounds', filename: 'virtual-background.webp', title: 'Zoom/Teams Virtual Background', width: 880, height: 520 },
  { id: 'digital-wallet', filename: 'digital-wallet-badge.webp', title: 'Lockscreen & Offline QR Badge', width: 480, height: 740 },
  { id: 'contact-management', filename: 'contact-directory.webp', title: 'Private Contact Directory', width: 880, height: 560 },
  { id: 'lead-capture', filename: 'lead-capture-flow.webp', title: 'Two-Way Lead Exchange Flow', width: 880, height: 560 },
  { id: 'analytics', filename: 'analytics-dashboard.webp', title: 'Card Analytics Dashboard', width: 880, height: 560 },
  { id: 'individuals', filename: 'individual-card-share.webp', title: 'Personal Card & Share Sheet', width: 480, height: 740 },
  { id: 'freelancers', filename: 'freelancer-portfolio-card.webp', title: 'Freelancer Portfolio & Booking Card', width: 480, height: 740 },
  { id: 'small-business', filename: 'small-business-workspace.webp', title: 'Small Business Card Hub', width: 880, height: 560 },
  { id: 'teams', filename: 'teams-card-grid.webp', title: 'Centralized Team Workspace', width: 880, height: 560 },
  { id: 'enterprise', filename: 'enterprise-admin-console.webp', title: 'Enterprise Governance Console', width: 880, height: 560 },
  { id: 'sales-teams', filename: 'sales-pipeline-leads.webp', title: 'Sales Team Pipeline & Lead Attribution', width: 880, height: 560 },
  { id: 'recruiters-and-networking', filename: 'recruiter-candidate-view.webp', title: 'Recruiter Candidate Capture & Notes', width: 880, height: 560 },
];

export const PrecisionQrGraphic: React.FC<{ size?: number; className?: string; dark?: boolean }> = ({
  size = 160,
  className = '',
  dark = false
}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
    <rect width="100" height="100" fill={dark ? '#0A0F1D' : '#FFFFFF'} rx="12" />
    
    {/* Top-Left Finder */}
    <rect x="8" y="8" width="24" height="24" rx="6" fill={dark ? '#FFFFFF' : '#0F172A'} />
    <rect x="12" y="12" width="16" height="16" rx="3" fill={dark ? '#0A0F1D' : '#FFFFFF'} />
    <rect x="16" y="16" width="8" height="8" rx="2" fill={dark ? '#FFFFFF' : '#0F172A'} />

    {/* Top-Right Finder */}
    <rect x="68" y="8" width="24" height="24" rx="6" fill={dark ? '#FFFFFF' : '#0F172A'} />
    <rect x="72" y="12" width="16" height="16" rx="3" fill={dark ? '#0A0F1D' : '#FFFFFF'} />
    <rect x="76" y="16" width="8" height="8" rx="2" fill={dark ? '#FFFFFF' : '#0F172A'} />

    {/* Bottom-Left Finder */}
    <rect x="8" y="68" width="24" height="24" rx="6" fill={dark ? '#FFFFFF' : '#0F172A'} />
    <rect x="12" y="72" width="16" height="16" rx="3" fill={dark ? '#0A0F1D' : '#FFFFFF'} />
    <rect x="16" y="76" width="8" height="8" rx="2" fill={dark ? '#FFFFFF' : '#0F172A'} />

    {/* Precision Data Modules */}
    <g fill={dark ? '#E2E8F0' : '#0F172A'}>
      <circle cx="39" cy="15" r="3" />
      <circle cx="49" cy="15" r="3" />
      <circle cx="59" cy="15" r="3" />
      <circle cx="15" cy="39" r="3" />
      <circle cx="15" cy="49" r="3" />
      <circle cx="15" cy="59" r="3" />

      <circle cx="39" cy="39" r="3.5" />
      <circle cx="49" cy="39" r="3.5" />
      <circle cx="59" cy="39" r="3.5" />
      <circle cx="39" cy="49" r="3.5" />
      <circle cx="59" cy="49" r="3.5" />
      <circle cx="39" cy="59" r="3.5" />
      <circle cx="49" cy="59" r="3.5" />
      <circle cx="59" cy="59" r="3.5" />

      <circle cx="75" cy="39" r="3" />
      <circle cx="85" cy="49" r="3" />
      <circle cx="75" cy="59" r="3" />
      <circle cx="39" cy="75" r="3" />
      <circle cx="49" cy="85" r="3" />
      <circle cx="59" cy="75" r="3" />

      <circle cx="74" cy="74" r="3.5" />
      <circle cx="84" cy="74" r="3.5" />
      <circle cx="74" cy="84" r="3.5" />
      <circle cx="84" cy="84" r="3.5" />
    </g>

    {/* Center Brand Emblem */}
    <rect x="42" y="42" width="16" height="16" rx="4" fill="#2563EB" />
    <path d="M47 47H53V49L49 53H53V54H47V52L51 48H47V47Z" fill="#FFFFFF" />
  </svg>
);

// 1. Digital Business Cards
function VisualDigitalBusinessCards() {
  return (
    <div
      id="visual-digital-business-cards"
      className="w-[480px] h-[740px] bg-[#FFFFFF] flex flex-col justify-between overflow-hidden relative font-sans select-none"
    >
      {/* iOS Status Bar */}
      <div className="pt-3 px-7 flex justify-between items-center text-xs font-semibold text-[#0F172A] z-20">
        <span className="font-bold tracking-tight">9:41</span>
        {/* Dynamic Island */}
        <div className="w-24 h-5 bg-[#0F172A] rounded-full mx-auto flex items-center justify-between px-2.5">
          <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
          <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          <span>5G</span>
          <div className="w-5 h-2.5 border border-[#0F172A] rounded-xs p-0.5 flex items-center">
            <div className="w-full h-full bg-[#0F172A] rounded-2xs" />
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-6 space-y-4 text-[#0F172A] flex-1 flex flex-col justify-between">
        <div>
          {/* Hero Cover Banner */}
          <div className="relative">
            <div className="h-32 rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] p-4 text-white flex justify-between items-start shadow-md overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(#38BDF8_1px,transparent_1px)] [background-size:12px_12px] opacity-20 pointer-events-none" />
              <div className="relative z-10 flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                <Award size={12} className="text-[#D6F279]" />
                <span className="text-[10px] font-bold tracking-widest uppercase">HeyHeyy Verified</span>
              </div>
              <div className="relative z-10 text-[10px] font-mono text-slate-300 bg-black/40 px-2.5 py-1 rounded-md">
                heyheyy.com/elena
              </div>
            </div>

            {/* High-Res Executive Avatar */}
            <div className="w-22 h-22 rounded-full border-4 border-white shadow-xl overflow-hidden absolute -bottom-10 left-5 bg-slate-200">
              <img
                src="/marketing/assets/elena.jpg"
                alt="Elena Rostova"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Name & Credentials */}
          <div className="pt-11 space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-2xl font-black tracking-tight text-[#0F172A]">Elena Rostova</h3>
              <CheckCircle2 size={20} className="text-[#2563EB] fill-[#2563EB]/10" />
            </div>
            <p className="text-sm font-bold text-[#2563EB]">VP of Product & Strategic Growth</p>
            <p className="text-xs text-[#64748B] font-medium">Horizon Technologies · Zurich & London</p>
          </div>
        </div>

        {/* Primary 1-Tap Save Action */}
        <div className="space-y-1.5">
          <div className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#1E293B] text-white font-bold text-base flex items-center justify-center gap-3 shadow-xl border border-slate-800">
            <Download size={20} className="text-[#D6F279]" />
            <span className="tracking-tight">Save Contact (vCard)</span>
          </div>
          <p className="text-[11px] text-center text-[#64748B] font-medium">
            1-Tap Direct Save · Apple Contacts & Google Contacts
          </p>
        </div>

        {/* Quick Action Channels Grid */}
        <div className="grid grid-cols-4 gap-2.5">
          <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 shadow-2xs hover:border-[#2563EB] transition-colors">
            <Phone size={18} className="text-[#2563EB]" />
            <span className="text-[11px] font-bold text-[#334155]">Call</span>
          </div>
          <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 shadow-2xs hover:border-[#2563EB] transition-colors">
            <Mail size={18} className="text-[#2563EB]" />
            <span className="text-[11px] font-bold text-[#334155]">Email</span>
          </div>
          <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 shadow-2xs hover:border-[#2563EB] transition-colors">
            <Globe size={18} className="text-[#2563EB]" />
            <span className="text-[11px] font-bold text-[#334155]">Website</span>
          </div>
          <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 shadow-2xs hover:border-[#2563EB] transition-colors">
            <Share2 size={18} className="text-[#2563EB]" />
            <span className="text-[11px] font-bold text-[#334155]">Share</span>
          </div>
        </div>

        {/* Enterprise Credentials / Bio */}
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-[#0F172A]">About Elena</span>
            <span className="text-[10px] font-mono text-[#059669] bg-[#ECFDF5] px-2 py-0.5 rounded font-bold">Encrypted Card</span>
          </div>
          <p className="text-[11px] text-[#64748B] leading-relaxed">
            Leading enterprise product protocols & identity infrastructure. Connecting global executive networks.
          </p>
        </div>

        {/* Apple Wallet Pass Peek */}
        <div className="p-3 rounded-2xl bg-[#0F172A] text-white flex justify-between items-center shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center font-bold text-xs"></div>
            <div>
              <p className="text-xs font-bold leading-tight">Apple Wallet Card Pass</p>
              <p className="text-[10px] text-slate-300">Offline Camera QR Ready</p>
            </div>
          </div>
          <span className="text-[10px] font-bold bg-[#D6F279] text-[#0F172A] px-2.5 py-1 rounded-full">Available</span>
        </div>

        {/* iOS Home Indicator */}
        <div className="w-32 h-1 bg-[#CBD5E1] rounded-full mx-auto" />
      </div>
    </div>
  );
}

// 2. Dynamic QR Business Cards
function VisualQrBusinessCards() {
  return (
    <div
      id="visual-qr-business-cards"
      className="w-[840px] h-[560px] bg-white p-10 flex items-center justify-between gap-10 overflow-hidden relative select-none"
    >
      <div className="space-y-5 flex-1 text-[#0F172A]">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-xs font-bold border border-blue-100">
          <QrCode size={15} />
          <span>Dynamic Scan Target · Over-The-Air</span>
        </div>
        <h3 className="text-3xl font-black tracking-tight leading-tight">
          Camera-Ready Precision QR
        </h3>
        <p className="text-sm text-[#475569] leading-relaxed">
          Engineered with maximum optical contrast ratio for instantaneous autofocus lock in low light, auditorium stages, or screen glare.
        </p>
        <div className="space-y-2.5 pt-1 text-sm font-semibold text-[#334155]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-[#2563EB]" />
            <span>0.2s Sub-second camera autofocus lock</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-[#2563EB]" />
            <span>Dynamic URL routing — updates live without reprinting</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-[#2563EB]" />
            <span>Export high-resolution SVG, 300 DPI CMYK & PNG</span>
          </div>
        </div>
        <div className="pt-2 flex items-center gap-3">
          <span className="px-4 py-2 rounded-xl bg-[#F8FAFC] text-xs font-mono font-bold text-[#0F172A] border border-[#CBD5E1] shadow-2xs">
            heyheyy.com/marcus
          </span>
          <span className="text-xs font-semibold text-[#059669] flex items-center gap-1.5 bg-[#ECFDF5] px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" /> Always Live
          </span>
        </div>
      </div>

      {/* The Physical Matte Obsidian Badge with Camera Viewfinder Target */}
      <div className="w-[360px] p-6 bg-[#0F172A] rounded-[32px] flex flex-col items-center gap-4 text-white shadow-2xl shrink-0 border border-slate-800 relative">
        <div className="w-10 h-2 bg-slate-700 rounded-full" />

        <div className="relative p-4 bg-white rounded-2xl shadow-inner">
          <div className="absolute -top-2 -left-2 w-5 h-5 border-t-3 border-l-3 border-[#38BDF8] rounded-tl-sm pointer-events-none" />
          <div className="absolute -top-2 -right-2 w-5 h-5 border-t-3 border-r-3 border-[#38BDF8] rounded-tr-sm pointer-events-none" />
          <div className="absolute -bottom-2 -left-2 w-5 h-5 border-b-3 border-l-3 border-[#38BDF8] rounded-bl-sm pointer-events-none" />
          <div className="absolute -bottom-2 -right-2 w-5 h-5 border-b-3 border-r-3 border-[#38BDF8] rounded-br-sm pointer-events-none" />
          <div className="absolute inset-x-0 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent shadow-[0_0_8px_#38BDF8] pointer-events-none" />

          <PrecisionQrGraphic size={200} />
        </div>

        <div className="w-full p-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-white/20 shrink-0">
            <img src="/marketing/assets/marcus.jpg" alt="Marcus Vance" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white truncate">Marcus Vance</p>
            <p className="text-[10px] text-slate-300 truncate">Head of Systems Architecture</p>
          </div>
          <span className="text-[10px] font-mono text-[#D6F279] font-bold bg-white/10 px-2 py-0.5 rounded">vCard</span>
        </div>

        <span className="text-[11px] font-mono uppercase tracking-widest text-[#D6F279] font-bold">
          Point Camera to Save
        </span>
      </div>
    </div>
  );
}

// 3. NFC Smart Cards
function VisualNfcBusinessCards() {
  return (
    <div
      id="visual-nfc-business-cards"
      className="w-[840px] h-[560px] bg-white p-10 flex items-center justify-between relative overflow-hidden select-none"
    >
      {/* Matte Black Titanium NFC Card in 3D Perspective */}
      <div className="w-[420px] h-[260px] bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0A0E17] rounded-3xl shadow-2xl border-2 border-slate-700/80 p-8 flex flex-col justify-between -rotate-8 z-20 relative">
        <div className="absolute inset-0 bg-[radial-gradient(#94A3B8_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />
        <div className="flex justify-between items-start relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-[#D6F279] text-[#0F172A] flex items-center justify-center font-black text-2xl shadow-md">
            H
          </div>
          <Wifi size={36} className="text-[#D6F279] animate-pulse" />
        </div>
        <div className="space-y-1 relative z-10">
          <p className="text-[11px] font-mono uppercase tracking-widest text-slate-400 font-bold">Contactless Smart Card</p>
          <p className="text-2xl font-black text-white tracking-tight">Alex Morgan</p>
          <p className="text-xs text-slate-300">Design Director · NTAG216 Protocol Verified</p>
        </div>
      </div>

      {/* Luminous Electromagnetic Pulse Rings */}
      <div className="absolute left-[360px] top-1/2 -translate-y-1/2 w-48 h-48 rounded-full border-2 border-[#D6F279]/60 bg-[#D6F279]/10 animate-ping z-15 pointer-events-none" />
      <div className="absolute left-[340px] top-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-[#2563EB]/40 bg-[#2563EB]/5 z-15 pointer-events-none" />

      {/* Smartphone Receiver */}
      <div className="w-[370px] h-[500px] bg-[#F8FAFC] rounded-[44px] shadow-2xl border-4 border-[#0F172A] p-6 flex flex-col justify-between z-10 relative">
        <div className="w-20 h-4 bg-[#0F172A] rounded-full mx-auto" />

        <div className="p-5 rounded-2xl bg-[#0F172A] text-white shadow-xl space-y-3.5 border border-slate-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wifi size={20} className="text-[#D6F279]" />
              <span className="text-sm font-bold">NFC Card Detected</span>
            </div>
            <span className="text-[10px] text-[#D6F279] font-mono bg-white/10 px-2 py-0.5 rounded font-bold">Instant</span>
          </div>
          <p className="text-xs text-slate-200 font-medium">
            Open Alex Morgan's digital card in Safari
          </p>
          <div className="w-full py-3 rounded-xl bg-[#2563EB] text-center text-xs font-bold text-white shadow-md flex items-center justify-center gap-2">
            <span>View Profile & Save Contact</span>
            <ArrowRight size={14} />
          </div>
        </div>

        <div className="text-center space-y-1 text-[#475569]">
          <p className="text-sm font-bold text-[#0F172A]">Zero App Friction</p>
          <p className="text-xs">Works with Apple Contacts & Google Contacts</p>
        </div>
      </div>
    </div>
  );
}

// 4. Email Signatures
function VisualEmailSignatures() {
  return (
    <div
      id="visual-email-signatures"
      className="w-[860px] h-[560px] bg-white flex flex-col overflow-hidden select-none"
    >
      <div className="bg-[#F8FAFC] border-b border-[#E2E8F0] px-6 py-3.5 flex items-center justify-between">
        <div className="flex gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-[#EF4444]" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#F59E0B]" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#10B981]" />
        </div>
        <span className="text-xs font-bold text-[#475569]">New Message — Client Follow Up</span>
        <div className="w-10" />
      </div>

      <div className="p-8 space-y-4 text-sm text-[#334155] flex-1 flex flex-col justify-between">
        <div className="space-y-2 border-b border-[#F1F5F9] pb-4">
          <p><span className="text-[#94A3B8] font-bold">To:</span> sarah.jenkins@starlightcap.com</p>
          <p><span className="text-[#94A3B8] font-bold">Subject:</span> Partnership Architecture & Team Rollout</p>
        </div>

        <p className="leading-relaxed text-sm text-[#334155]">
          Hi Sarah,<br /><br />
          It was wonderful connecting earlier today. Attached are the architectural specs and identity privacy protocols we discussed. Feel free to save my details directly below or book a follow-up session.
        </p>

        <div className="pt-5 border-t-2 border-[#E2E8F0] flex items-center gap-6">
          <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-md shrink-0">
            <img src="/marketing/assets/james.jpg" alt="James Sullivan" className="w-full h-full object-cover" />
          </div>

          <div className="border-l-3 border-[#2563EB] pl-5 space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-lg font-black text-[#0F172A]">James Sullivan</p>
              <CheckCircle2 size={16} className="text-[#2563EB]" />
            </div>
            <p className="text-xs font-bold text-[#2563EB]">Lead Integration Engineer · HeyHeyy</p>
            <p className="text-xs text-[#64748B]">+1 (415) 890-2341 · james@heyheyy.com</p>
            <div className="flex items-center gap-3 pt-1 text-xs font-bold">
              <span className="text-[#2563EB] underline">heyheyy.com/james</span>
              <span className="text-[#0F172A] bg-[#EFF6FF] px-2.5 py-1 rounded-md">Book 15-min Call</span>
            </div>
          </div>

          <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl flex flex-col items-center gap-1 shrink-0">
            <PrecisionQrGraphic size={76} />
            <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold">Scan Contact</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// 5. Virtual Backgrounds
function VisualVirtualBackgrounds() {
  return (
    <div
      id="visual-virtual-backgrounds"
      className="w-[880px] h-[520px] bg-[#0A0E17] flex flex-col justify-between relative overflow-hidden select-none"
    >
      <img
        src="/marketing/assets/loft-bg.jpg"
        alt="Studio Background"
        className="absolute inset-0 w-full h-full object-cover opacity-60"
      />

      <div className="p-4 flex justify-between items-center bg-black/60 backdrop-blur-md z-20 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full bg-[#10B981] animate-pulse" />
          <span className="text-sm font-bold text-white">Q4 Global Executive Forum (48 Attendees)</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-[#D6F279] bg-white/10 px-2.5 py-1 rounded font-bold">1080p HD Studio</span>
        </div>
      </div>

      <div className="absolute left-1/4 bottom-14 w-88 h-96 rounded-t-full border border-white/20 bg-black/20 backdrop-blur-xs flex items-center justify-center">
        <div className="text-center space-y-1">
          <span className="text-xs text-white/60 font-mono font-medium block">Presenter Silhouette Safe Zone</span>
          <span className="text-[10px] text-white/40 font-mono block">Zero branding overlap</span>
        </div>
      </div>

      <div className="absolute top-18 right-8 p-5 bg-[#0F172A]/90 backdrop-blur-xl rounded-3xl shadow-2xl flex items-center gap-4 border border-white/20 z-20 text-white">
        <div className="p-1.5 bg-white rounded-2xl shadow-sm">
          <PrecisionQrGraphic size={96} />
        </div>
        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#38BDF8] bg-blue-900/40 px-2 py-0.5 rounded">
            Scan to Connect
          </span>
          <p className="text-base font-bold text-white">Elena Brooks</p>
          <p className="text-xs text-slate-300">Managing Director · Meridian Group</p>
          <p className="text-xs text-[#D6F279] font-mono">heyheyy.com/elena</p>
        </div>
      </div>

      <div className="p-4 bg-black/70 backdrop-blur-md flex justify-center items-center gap-5 text-white text-xs font-semibold z-20 border-t border-white/10">
        <span className="px-4 py-1.5 rounded-full bg-slate-800">Mute</span>
        <span className="px-4 py-1.5 rounded-full bg-slate-800">Stop Video</span>
        <span className="px-4 py-1.5 rounded-full bg-[#2563EB] font-bold">Virtual Background Active</span>
        <span className="px-4 py-1.5 rounded-full bg-red-600">Leave</span>
      </div>
    </div>
  );
}

// 6. Digital Wallet
function VisualDigitalWallet() {
  return (
    <div
      id="visual-digital-wallet"
      className="w-[480px] h-[740px] bg-[#0A0F1D] p-7 text-white flex flex-col justify-between overflow-hidden relative select-none"
    >
      <div className="text-center space-y-1 pt-1">
        <p className="text-sm text-slate-400 font-medium">Tuesday, October 14</p>
        <p className="text-6xl font-extralight tracking-tight">09:41</p>
      </div>

      <div className="bg-white text-[#0F172A] rounded-3xl p-6 shadow-2xl space-y-4 my-auto border border-slate-200">
        <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#0F172A] text-white flex items-center justify-center text-sm font-black">H</div>
            <span className="text-sm font-bold tracking-tight">HeyHeyy Identity Pass</span>
          </div>
          <span className="text-xs font-mono text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-full font-bold">Offline Ready</span>
        </div>

        <div className="flex justify-center p-4 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0]">
          <PrecisionQrGraphic size={200} />
        </div>

        <div className="text-center space-y-1">
          <p className="text-xl font-black text-[#0F172A]">David Chen</p>
          <p className="text-sm text-[#2563EB] font-bold">VP Technology · Apex Ventures</p>
          <p className="text-xs text-[#64748B]">Scan with camera to save contact instantly</p>
        </div>
      </div>

      <div className="text-center pb-2">
        <span className="text-xs text-slate-300 bg-white/10 px-5 py-2 rounded-full backdrop-blur-md font-medium border border-white/10">
          Double-click side button to open
        </span>
      </div>
    </div>
  );
}

// 7. Contact Management
function VisualContactManagement() {
  return (
    <div
      id="visual-contact-management"
      className="w-[880px] h-[560px] bg-white flex flex-col justify-between overflow-hidden select-none"
    >
      <div className="p-6 border-b border-[#E2E8F0] flex justify-between items-center bg-[#F8FAFC]">
        <div>
          <h3 className="text-xl font-black text-[#0F172A]">Workspace Contact Directory</h3>
          <p className="text-xs text-[#64748B]">148 Captured Leads & Reciprocal Contact Exchanges</p>
        </div>
        <div className="flex gap-2.5">
          <button className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#334155] flex items-center gap-2 bg-white">
            <Filter size={14} /> Filter
          </button>
          <button className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-bold flex items-center gap-2 shadow-sm">
            <FileSpreadsheet size={14} /> Export CSV / vCard
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 bg-white px-6 py-3.5 text-xs font-bold text-[#64748B] uppercase tracking-wider border-b border-[#E2E8F0]">
        <div className="col-span-4">Contact & Title</div>
        <div className="col-span-3">Company</div>
        <div className="col-span-3">Acquisition Source</div>
        <div className="col-span-2 text-right">Status</div>
      </div>

      <div className="divide-y divide-[#F1F5F9] text-sm text-[#334155] flex-1">
        {[
          { name: 'Sarah Jenkins', role: 'Head of Growth', company: 'Starlight Capital', source: 'Web Summit NFC Tap', status: 'Followed Up', img: '/marketing/assets/sophie.jpg' },
          { name: 'David Chen', role: 'VP Engineering', company: 'Nova Robotics', source: 'Direct QR Scan', status: 'New Lead', img: '/marketing/assets/david.jpg' },
          { name: 'Marcus Vance', role: 'Chief Architect', company: 'Vector Labs', source: 'Virtual Background', status: 'Qualified', img: '/marketing/assets/marcus.jpg' },
          { name: 'Elena Rostova', role: 'VP Product', company: 'Horizon Tech', source: 'Email Signature', status: 'Meeting Booked', img: '/marketing/assets/elena.jpg' },
          { name: 'James Sullivan', role: 'Lead Engineer', company: 'Apex Global', source: 'Direct Profile Link', status: 'New Lead', img: '/marketing/assets/james.jpg' },
        ].map((c, i) => (
          <div key={i} className="grid grid-cols-12 px-6 py-3.5 items-center hover:bg-[#F8FAFC]">
            <div className="col-span-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 shrink-0">
                <img src={c.img} alt={c.name} className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="font-bold text-[#0F172A]">{c.name}</p>
                <p className="text-xs text-[#64748B]">{c.role}</p>
              </div>
            </div>
            <div className="col-span-3 font-semibold text-xs text-[#334155]">{c.company}</div>
            <div className="col-span-3">
              <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-xs font-semibold text-[#475569]">{c.source}</span>
            </div>
            <div className="col-span-2 text-right">
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                c.status === 'New Lead' ? 'bg-[#ECFDF5] text-[#059669]' :
                c.status === 'Meeting Booked' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'bg-[#F1F5F9] text-[#64748B]'
              }`}>
                {c.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 8. Lead Capture Flow
function VisualLeadCapture() {
  return (
    <div
      id="visual-lead-capture"
      className="w-[880px] h-[560px] bg-white p-8 flex items-center justify-between gap-6 overflow-hidden select-none"
    >
      <div className="w-[410px] bg-[#F8FAFC] rounded-3xl p-6 border border-[#E2E8F0] space-y-4 shadow-sm">
        <div className="border-b border-[#E2E8F0] pb-3">
          <span className="text-xs font-mono uppercase tracking-wider font-bold text-[#2563EB] bg-[#EFF6FF] px-2.5 py-1 rounded-md">Step 1 · Reciprocal Form</span>
          <h4 className="text-lg font-black text-[#0F172A] mt-2">Connect with Elena</h4>
          <p className="text-xs text-[#64748B]">Share your details back to her team in 1 tap.</p>
        </div>

        <div className="space-y-2.5 text-xs">
          <div>
            <label className="text-xs font-bold text-[#475569]">Your Name</label>
            <div className="p-2.5 rounded-xl border border-[#CBD5E1] bg-white font-bold text-sm text-[#0F172A]">David Chen</div>
          </div>
          <div>
            <label className="text-xs font-bold text-[#475569]">Work Email</label>
            <div className="p-2.5 rounded-xl border border-[#CBD5E1] bg-white font-semibold text-xs text-[#0F172A]">david@novarobotics.io</div>
          </div>
          <div>
            <label className="text-xs font-bold text-[#475569]">Company & Title</label>
            <div className="p-2.5 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#64748B]">VP of Engineering, Nova Robotics</div>
          </div>
          <div className="w-full py-3.5 rounded-xl bg-[#2563EB] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md">
            <span>Send Contact Details</span>
            <ArrowRight size={16} />
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 text-[#2563EB] shrink-0">
        <span className="text-xs font-mono font-bold uppercase tracking-wider bg-white px-3 py-1.5 rounded-full shadow-md border border-[#E2E8F0]">Instant Sync</span>
        <div className="w-12 h-1.5 bg-gradient-to-r from-[#2563EB] to-[#10B981] rounded-full" />
      </div>

      <div className="w-[410px] bg-[#F8FAFC] rounded-3xl p-6 border border-[#E2E8F0] space-y-4 shadow-sm">
        <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-md">Step 2 · CRM Inbox</span>
            <h4 className="text-lg font-black text-[#0F172A] mt-2">New Lead Received</h4>
          </div>
          <span className="text-xs text-[#059669] font-bold flex items-center gap-1"><CheckCircle2 size={16} /> Verified</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] space-y-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200">
              <img src="/marketing/assets/david.jpg" alt="David Chen" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="font-bold text-base text-[#0F172A]">David Chen</p>
              <p className="text-xs text-[#64748B]">VP of Engineering · Nova Robotics</p>
            </div>
          </div>
          <div className="text-xs space-y-1.5 text-[#334155] border-t border-[#E2E8F0] pt-3">
            <p><span className="text-[#94A3B8] font-bold">Email:</span> david@novarobotics.io</p>
            <p><span className="text-[#94A3B8] font-bold">Attribution:</span> Elena's NFC Card (London Summit)</p>
          </div>
          <div className="flex gap-2 pt-2">
            <span className="px-3 py-1.5 rounded-xl bg-[#0F172A] text-white text-xs font-bold">Save vCard</span>
            <span className="px-3 py-1.5 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#334155] bg-white">Export CRM</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// 9. Analytics Dashboard
function VisualAnalytics() {
  return (
    <div
      id="visual-analytics"
      className="w-[880px] h-[560px] bg-white p-8 flex flex-col justify-between overflow-hidden select-none"
    >
      <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-4">
        <div>
          <h3 className="text-2xl font-black text-[#0F172A]">Card Telemetry & Engagement</h3>
          <p className="text-xs text-[#64748B]">Real-time engagement telemetry across team cards and channels</p>
        </div>
        <div className="flex gap-2">
          <span className="px-4 py-1.5 rounded-xl bg-[#F1F5F9] text-xs font-bold text-[#0F172A] border border-[#CBD5E1]">Last 30 Days</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-2xs">
          <span className="text-xs font-bold text-[#64748B] uppercase">Total Views</span>
          <p className="text-3xl font-black text-[#0F172A]">18,420</p>
          <span className="text-xs text-[#059669] font-bold flex items-center gap-1"><TrendingUp size={14} /> +34% vs last mo</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-2xs">
          <span className="text-xs font-bold text-[#64748B] uppercase">QR Scans</span>
          <p className="text-3xl font-black text-[#2563EB]">8,940</p>
          <span className="text-xs text-[#059669] font-bold flex items-center gap-1"><TrendingUp size={14} /> +22% active</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-2xs">
          <span className="text-xs font-bold text-[#64748B] uppercase">vCard Saves</span>
          <p className="text-3xl font-black text-[#0F172A]">4,680</p>
          <span className="text-xs text-[#059669] font-bold flex items-center gap-1"><TrendingUp size={14} /> +41% exports</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-2xs">
          <span className="text-xs font-bold text-[#64748B] uppercase">Save Conversion</span>
          <p className="text-3xl font-black text-[#059669]">52.3%</p>
          <span className="text-xs text-[#64748B] font-bold">4.8× vs paper cards</span>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm font-bold text-[#0F172A]">Daily Scans & vCard Downloads</span>
          <div className="flex gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#2563EB]" /> QR Scans</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#84CC16]" /> vCard Saves</span>
          </div>
        </div>
        <svg className="w-full h-24" viewBox="0 0 800 120" fill="none">
          <defs>
            <linearGradient id="chartGradBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="chartGradLime" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#84CC16" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#84CC16" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <path d="M0,100 Q100,70 200,85 T400,45 T600,25 T800,15 L800,120 L0,120 Z" fill="url(#chartGradBlue)" />
          <path d="M0,100 Q100,70 200,85 T400,45 T600,25 T800,15" stroke="#2563EB" strokeWidth="4" fill="none" />
          <path d="M0,110 Q100,90 200,98 T400,65 T600,45 T800,35 L800,120 L0,120 Z" fill="url(#chartGradLime)" />
          <path d="M0,110 Q100,90 200,98 T400,65 T600,45 T800,35" stroke="#84CC16" strokeWidth="4" fill="none" />
        </svg>
      </div>
    </div>
  );
}

// 10. Individuals (Personal Profile & Quick Share Sheet - Light Mode)
function VisualIndividuals() {
  return (
    <div
      id="visual-individuals"
      className="w-[480px] h-[740px] bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between overflow-hidden font-sans select-none relative"
    >
      {/* Phone Header / Dynamic Island */}
      <div className="pt-3 px-7 flex justify-between items-center text-xs text-[#0F172A] font-medium z-10">
        <span className="font-bold text-[#0F172A]">9:41</span>
        <div className="w-24 h-4.5 bg-[#0F172A] rounded-full mx-auto" />
        <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold">
          <span>5G</span>
          <div className="w-5 h-2.5 border-2 border-[#0F172A] rounded-xs p-0.5 flex items-center">
            <div className="w-full h-full bg-[#10B981] rounded-2xs" />
          </div>
        </div>
      </div>

      {/* Main Identity Card */}
      <div className="mx-5 my-auto bg-white rounded-[32px] border border-[#E2E8F0] shadow-xl overflow-hidden flex flex-col justify-between">
        {/* Banner with Refined Light Gradient */}
        <div className="h-24 bg-gradient-to-r from-[#EFF6FF] via-[#DBEAFE] to-[#EFF6FF] p-4 flex justify-between items-start relative border-b border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-blue-200 text-[10px] font-mono font-bold tracking-wider text-[#2563EB] shadow-2xs">
            <CheckCircle2 size={12} className="text-[#2563EB]" />
            <span>HEYHEYY VERIFIED · SOLO PRO</span>
          </div>
          <span className="text-[11px] font-mono text-[#64748B] font-bold">heyheyy.com/sophie</span>
        </div>

        {/* Profile & Avatar */}
        <div className="px-6 pb-6 pt-0 relative -mt-10 space-y-4">
          <div className="flex items-end justify-between">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-4 border-white shadow-lg bg-slate-100">
                <img src="/marketing/assets/sophie.jpg" alt="Sophie Laurent" className="w-full h-full object-cover" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#10B981] border-2 border-white flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              </span>
            </div>
            <div className="text-right">
              <span className="px-3 py-1 rounded-full bg-[#EFF6FF] border border-blue-200 text-[#2563EB] text-xs font-bold">
                1-Tap vCard Save
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-2xl font-black text-[#0F172A] tracking-tight">Sophie Laurent</h3>
              <CheckCircle2 size={18} className="text-[#2563EB] shrink-0" />
            </div>
            <p className="text-sm font-bold text-[#2563EB]">Independent Technology Advisor</p>
            <p className="text-xs text-[#64748B] font-medium">Paris & San Francisco · Ex-Stripe Advisory</p>
            <p className="text-xs text-[#334155] pt-1 leading-relaxed">
              Advising high-growth fintech founders on scaling protocols, security architecture, and cross-border expansion.
            </p>
          </div>

          {/* Quick Action Tiles */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 hover:border-[#2563EB] transition-colors shadow-2xs">
              <Phone size={16} className="text-[#2563EB]" />
              <span className="text-[10px] font-bold text-[#334155]">Call</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 hover:border-[#2563EB] transition-colors shadow-2xs">
              <Mail size={16} className="text-[#2563EB]" />
              <span className="text-[10px] font-bold text-[#334155]">Email</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 hover:border-[#2563EB] transition-colors shadow-2xs">
              <Calendar size={16} className="text-[#2563EB]" />
              <span className="text-[10px] font-bold text-[#334155]">Book 30m</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 hover:border-[#2563EB] transition-colors shadow-2xs">
              <Globe size={16} className="text-[#2563EB]" />
              <span className="text-[10px] font-bold text-[#334155]">Website</span>
            </div>
          </div>

          {/* Save Contact Button */}
          <div className="w-full py-3.5 rounded-2xl bg-[#0F172A] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:bg-slate-800 transition-colors">
            <Download size={18} className="text-[#D6F279]" />
            <span>Save Contact (vCard)</span>
          </div>

          {/* Quick Share Sheet Drawer */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3">
            <div className="p-1.5 bg-white rounded-xl border border-[#E2E8F0] shadow-2xs shrink-0">
              <PrecisionQrGraphic size={52} />
            </div>
            <div className="flex-1 space-y-0.5">
              <span className="text-[10px] font-mono uppercase font-bold text-[#2563EB]">Camera-Ready Dynamic QR</span>
              <p className="text-xs font-bold text-[#0F172A]">Share In 1 Tap</p>
              <p className="text-[11px] text-[#64748B]">Recipient opens in browser. Zero app required.</p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-bold text-[#0F172A] shrink-0 flex items-center gap-1 shadow-2xs">
              <Copy size={12} />
              <span>Copy Link</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Home Indicator */}
      <div className="pb-3 text-center">
        <div className="w-32 h-1 bg-[#CBD5E1] rounded-full mx-auto" />
      </div>
    </div>
  );
}

// 11. Freelancers (Marcus Vance Portfolio & Booking - Light Mode)
function VisualFreelancers() {
  return (
    <div
      id="visual-freelancers"
      className="w-[480px] h-[740px] bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between overflow-hidden select-none relative font-sans"
    >
      {/* Phone Header / Dynamic Island */}
      <div className="pt-3 px-7 flex justify-between items-center text-xs text-[#0F172A] font-medium z-10">
        <span className="font-bold text-[#0F172A]">9:41</span>
        <div className="w-24 h-4.5 bg-[#0F172A] rounded-full mx-auto" />
        <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold">
          <span>5G</span>
          <div className="w-5 h-2.5 border-2 border-[#0F172A] rounded-xs p-0.5 flex items-center">
            <div className="w-full h-full bg-[#10B981] rounded-2xs" />
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div className="mx-5 my-auto bg-white rounded-[32px] border border-[#E2E8F0] shadow-xl p-6 space-y-4">
        {/* Availability Header */}
        <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-ping" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#059669]">Available For Q4 Projects</span>
          </div>
          <span className="text-xs font-mono text-[#64748B] font-bold">heyheyy.com/marcus</span>
        </div>

        {/* Identity */}
        <div className="flex items-center gap-4">
          <div className="w-18 h-18 rounded-2xl overflow-hidden border-2 border-[#2563EB] shadow-md shrink-0 bg-slate-100">
            <img src="/marketing/assets/marcus.jpg" alt="Marcus Vance" className="w-full h-full object-cover" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-[#0F172A]">Marcus Vance</h3>
              <CheckCircle2 size={16} className="text-[#2563EB]" />
            </div>
            <p className="text-xs font-bold text-[#2563EB]">Principal Designer & Brand Architect</p>
            <p className="text-[11px] text-[#64748B] font-medium">12+ Years · 40+ Shipped Products Worldwide</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="py-3 rounded-xl bg-[#2563EB] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:bg-blue-600 transition-colors">
            <Calendar size={15} className="text-[#D6F279]" />
            <span>Book Discovery Call</span>
          </div>
          <div className="py-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-100 transition-colors shadow-2xs">
            <Download size={15} className="text-[#2563EB]" />
            <span>Save vCard</span>
          </div>
        </div>

        {/* Portfolio Showcase Cards */}
        <div className="space-y-2 pt-1 border-t border-[#F1F5F9]">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">Featured Client Shipments</span>
            <span className="text-[10px] text-[#2563EB] font-mono font-bold">4 Case Studies</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {/* Project 1 */}
            <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 shadow-2xs">
              <div className="h-16 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 p-2.5 flex flex-col justify-between text-white shadow-xs">
                <span className="text-[10px] font-mono font-bold">Starlight Pay</span>
                <span className="text-xs font-black tracking-tight">$28,450.00</span>
              </div>
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Fintech Platform Rebrand</p>
                <p className="text-[10px] text-[#059669] font-bold">+140% Conversion Lift</p>
              </div>
            </div>

            {/* Project 2 */}
            <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 shadow-2xs">
              <div className="h-16 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 p-2.5 flex flex-col justify-between text-white shadow-xs">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D6F279]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0F172A]" />
                </div>
                <span className="text-[10px] font-mono font-bold">Orbit UI Tokens</span>
              </div>
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Design System & Tokens</p>
                <p className="text-[10px] text-[#2563EB] font-bold">42 React Components</p>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Endorsement */}
        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-[#2563EB]" />
            <span className="text-[#334155] font-semibold text-[11px]">Cal.com & Stripe Verified Integration</span>
          </div>
          <span className="text-[10px] font-mono text-[#059669] font-bold">Active</span>
        </div>
      </div>

      {/* Bottom Home Indicator */}
      <div className="pb-3 text-center">
        <div className="w-32 h-1 bg-[#CBD5E1] rounded-full mx-auto" />
      </div>
    </div>
  );
}

// 12. Small Business (Apex Studio Card Hub)
function VisualSmallBusiness() {
  return (
    <div
      id="visual-small-business"
      className="w-[880px] h-[560px] bg-white flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      {/* Top Console Bar */}
      <div className="px-7 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
            <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
            <span className="w-3 h-3 rounded-full bg-[#10B981]" />
          </div>
          <div className="h-4 w-px bg-slate-300" />
          <h3 className="text-sm font-bold text-[#0F172A]">Apex Architectural Studio · Small Business Card Hub</h3>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-md border border-emerald-200">
            6 of 10 Seats Active ($12.99/mo)
          </span>
          <button className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold shadow-xs">
            + Add Staff Card
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-4 gap-4 px-7 pt-4">
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5 shadow-2xs">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Active Cards</span>
          <p className="text-xl font-black text-[#0F172A]">6 Cards</p>
          <span className="text-[10px] text-[#059669] font-bold">Flat Team Plan</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5 shadow-2xs">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Client Inquiries</span>
          <p className="text-xl font-black text-[#2563EB]">284 Leads</p>
          <span className="text-[10px] text-[#059669] font-bold">+38% vs last month</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5 shadow-2xs">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Brand Compliance</span>
          <p className="text-xl font-black text-[#059669]">100% Locked</p>
          <span className="text-[10px] text-[#64748B] font-bold">Palette #355C48</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5 shadow-2xs">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Save Conversion</span>
          <p className="text-xl font-black text-[#0F172A]">68.4%</p>
          <span className="text-[10px] text-[#059669] font-bold">1-Tap vCard</span>
        </div>
      </div>

      {/* 4 Cards Grid */}
      <div className="grid grid-cols-4 gap-4 px-7 py-2 flex-1 items-stretch">
        {[
          { name: 'Arthur Pendelton', role: 'Principal Architect', email: 'arthur@apex.com', img: '/marketing/assets/marcus.jpg', scans: '1,240 scans', status: 'NFC Active', tag: 'Commercial' },
          { name: 'Claire Dubois', role: 'Design Director', email: 'claire@apex.com', img: '/marketing/assets/elena.jpg', scans: '980 scans', status: 'QR Ready', tag: 'Interiors' },
          { name: 'Liam Zhang', role: 'Project Manager', email: 'liam@apex.com', img: '/marketing/assets/david.jpg', scans: '640 scans', status: 'NFC Active', tag: 'Operations' },
          { name: 'Sarah Miller', role: 'Client Relations', email: 'sarah@apex.com', img: '/marketing/assets/sophie.jpg', scans: '1,890 scans', status: 'Top Leads', tag: 'New Business' },
        ].map((m, i) => (
          <div key={i} className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 flex flex-col justify-between shadow-xs hover:border-[#355C48] transition-colors">
            <div className="space-y-3">
              <div className="h-12 rounded-xl bg-[#355C48] p-2 flex justify-between items-start text-white">
                <span className="text-[9px] font-mono uppercase font-bold tracking-wider">Apex Studio</span>
                <span className="w-2 h-2 rounded-full bg-[#D6F279]" />
              </div>
              <div className="flex items-center gap-2.5 -mt-6 ml-2">
                <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-white shadow-md shrink-0">
                  <img src={m.img} alt={m.name} className="w-full h-full object-cover" />
                </div>
                <div className="pt-4">
                  <p className="text-xs font-bold text-[#0F172A] leading-tight">{m.name}</p>
                  <p className="text-[10px] text-[#64748B]">{m.role}</p>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-[10px] space-y-1 text-slate-600">
                <p className="font-mono text-slate-800 font-semibold truncate">{m.email}</p>
                <div className="flex justify-between items-center text-[9px]">
                  <span className="text-slate-400 font-medium">Focus:</span>
                  <span className="font-bold text-[#355C48] bg-emerald-50 px-1.5 py-0.5 rounded">{m.tag}</span>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-[#F1F5F9] flex justify-between items-center text-[10px]">
              <span className="font-mono text-[#64748B] font-bold">{m.scans}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] font-bold">{m.status}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Footer */}
      <div className="px-7 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-xs text-[#64748B]">
        <span className="flex items-center gap-1.5 font-medium">
          <Shield size={14} className="text-[#355C48]" />
          <span>Locked corporate branding across all employee passes. Zero rogue edits.</span>
        </span>
        <span className="font-bold text-[#2563EB]">cards.apexarchitects.com</span>
      </div>
    </div>
  );
}

// 13. Teams (Meridian Labs Team Console)
function VisualTeams() {
  return (
    <div
      id="visual-teams"
      className="w-[880px] h-[560px] bg-white flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      {/* Top Navigation */}
      <div className="px-7 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
            <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
            <span className="w-3 h-3 rounded-full bg-[#10B981]" />
          </div>
          <div className="h-4 w-px bg-slate-300" />
          <h3 className="text-sm font-bold text-[#0F172A]">Meridian Labs Workspace · 24 Employee Cards</h3>
        </div>
        <div className="flex items-center gap-2.5">
          <button className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-bold text-[#334155] bg-white">
            Export Roster CSV
          </button>
          <button className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold shadow-xs">
            + Invite Member
          </button>
        </div>
      </div>

      {/* Workspace KPI Bar */}
      <div className="grid grid-cols-4 gap-4 px-7 pt-4">
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Active Deployment</span>
          <p className="text-xl font-black text-[#0F172A]">24 / 25 Cards</p>
          <span className="text-[10px] text-[#059669] font-bold">96% Adoption</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Total Impressions</span>
          <p className="text-xl font-black text-[#2563EB]">48,920</p>
          <span className="text-[10px] text-[#059669] font-bold">+34% MoM</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Leads Captured</span>
          <p className="text-xl font-black text-[#0F172A]">1,420</p>
          <span className="text-[10px] text-[#059669] font-bold">Auto-Synced to CRM</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Brand Governance</span>
          <p className="text-xl font-black text-[#059669]">100% Locked</p>
          <span className="text-[10px] text-[#64748B] font-bold">No Rogue Fonts/Colors</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-5 px-7 pt-2 border-b border-[#F1F5F9] text-xs font-bold text-[#64748B]">
        <span className="text-[#2563EB] border-b-2 border-[#2563EB] pb-2 cursor-pointer">All Members (24)</span>
        <span className="pb-2 cursor-pointer hover:text-[#0F172A]">Leadership (4)</span>
        <span className="pb-2 cursor-pointer hover:text-[#0F172A]">Engineering (10)</span>
        <span className="pb-2 cursor-pointer hover:text-[#0F172A]">Sales & Growth (8)</span>
        <span className="pb-2 cursor-pointer hover:text-[#0F172A]">Design (2)</span>
      </div>

      {/* Roster Table */}
      <div className="divide-y divide-[#F1F5F9] px-7 text-xs flex-1">
        {[
          { name: 'Elena Brooks', role: 'Head of Product', dept: 'Leadership', views: '1,482 views', saves: '424 saves', badge: 'NFC Active', img: '/marketing/assets/elena-b.jpg' },
          { name: 'Marcus Vance', role: 'Staff Brand Architect', dept: 'Design', views: '2,612 views', saves: '689 saves', badge: 'Dynamic QR', img: '/marketing/assets/marcus.jpg' },
          { name: 'David Chen', role: 'VP Engineering', dept: 'Engineering', views: '1,320 views', saves: '388 saves', badge: 'NFC Active', img: '/marketing/assets/david.jpg' },
          { name: 'Elena Rostova', role: 'VP Growth & Partnerships', dept: 'Sales', views: '3,890 views', saves: '1,245 saves', badge: 'Top Performer', img: '/marketing/assets/elena.jpg' },
        ].map((e, i) => (
          <div key={i} className="py-2.5 flex justify-between items-center hover:bg-[#F8FAFC]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 shadow-2xs">
                <img src={e.img} alt={e.name} className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="font-bold text-[#0F172A] text-xs">{e.name}</p>
                <p className="text-[11px] text-[#64748B]">{e.role} · <span className="font-semibold text-slate-500">{e.dept}</span></p>
              </div>
            </div>
            <div className="flex items-center gap-6 text-xs">
              <span className="font-mono text-[#64748B]">{e.views}</span>
              <span className="font-mono text-[#2563EB] font-bold">{e.saves}</span>
              <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                e.badge === 'Top Performer' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'bg-[#ECFDF5] text-[#059669]'
              }`}>
                {e.badge}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-7 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-xs text-[#64748B]">
        <span>Corporate Policy: Centralized Lead Attribution · Custom Domain: <b className="text-[#0F172A]">cards.meridianlabs.io</b></span>
        <span className="text-[#059669] font-bold flex items-center gap-1"><CheckCircle2 size={13} /> Synchronized Live</span>
      </div>
    </div>
  );
}

// 14. Enterprise (ACME Global Governance & Security)
function VisualEnterprise() {
  return (
    <div
      id="visual-enterprise"
      className="w-[880px] h-[560px] bg-white flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      {/* Top Header */}
      <div className="px-7 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
            <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
            <span className="w-3 h-3 rounded-full bg-[#10B981]" />
          </div>
          <div className="h-4 w-px bg-slate-300" />
          <h3 className="text-sm font-bold text-[#0F172A]">Enterprise Governance & Security Console · ACME Global (2,400 Seats)</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-md border border-emerald-200">
            SOC2 Type II & GDPR Verified
          </span>
          <button className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold">
            Security Settings
          </button>
        </div>
      </div>

      {/* Security Modules Grid */}
      <div className="grid grid-cols-3 gap-4 px-7 pt-4">
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 shadow-2xs">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#64748B] uppercase">SAML 2.0 / SCIM Sync</span>
            <span className="text-[10px] text-[#059669] font-bold">Active</span>
          </div>
          <p className="text-sm font-black text-[#0F172A] flex items-center gap-1.5">
            <CheckCircle2 size={16} className="text-[#059669]" />
            <span>Okta & Azure AD Connected</span>
          </p>
          <p className="text-[11px] text-[#64748B]">Automated user provisioning active (SCIM 2.0)</p>
        </div>

        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 shadow-2xs">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#64748B] uppercase">Dedicated Subdomain</span>
            <span className="text-[10px] text-[#2563EB] font-bold">Enterprise SSL</span>
          </div>
          <p className="text-sm font-mono font-black text-[#2563EB]">cards.acmeglobal.com</p>
          <p className="text-[11px] text-[#64748B]">Cloudflare Enterprise Edge routing (0ms latency)</p>
        </div>

        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 shadow-2xs">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#64748B] uppercase">Zero-Trust Isolation</span>
            <span className="text-[10px] text-[#059669] font-bold">PostgreSQL RLS</span>
          </div>
          <p className="text-sm font-black text-[#0F172A]">Zero AI Data Retention Guarantee</p>
          <p className="text-[11px] text-[#64748B]">Tenant row-level isolation & 30-day soft recovery</p>
        </div>
      </div>

      {/* Real-time Audit Stream */}
      <div className="px-7 py-2">
        <div className="border border-[#E2E8F0] rounded-2xl overflow-hidden bg-white shadow-2xs">
          <div className="bg-[#F8FAFC] px-5 py-2.5 font-bold text-xs text-[#64748B] border-b border-[#E2E8F0] flex justify-between items-center">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              <span>Real-Time Audit Log & Provisioning Activity</span>
            </span>
            <span className="text-[11px] font-mono text-slate-500">Live Telemetry Stream</span>
          </div>
          <div className="divide-y divide-[#F1F5F9] px-5 text-xs">
            <div className="py-2.5 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] font-mono font-bold text-[10px]">SCIM</span>
                <span className="font-semibold text-[#0F172A]">Automated seat provisioning: 18 new enterprise sales reps onboarded via Okta</span>
              </div>
              <span className="text-[#64748B] font-mono text-[11px]">10:42 AM</span>
            </div>
            <div className="py-2.5 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded bg-[#ECFDF5] text-[#059669] font-mono font-bold text-[10px]">POLICY</span>
                <span className="font-semibold text-[#0F172A]">Mandatory GDPR & vCard privacy disclaimer policy locked across all 2,400 passes</span>
              </div>
              <span className="text-[#64748B] font-mono text-[11px]">09:15 AM</span>
            </div>
            <div className="py-2.5 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded bg-[#FEF2F2] text-[#EF4444] font-mono font-bold text-[10px]">REVOKE</span>
                <span className="font-semibold text-[#0F172A]">Instant session & NFC pass revocation executed for departing personnel (4ms)</span>
              </div>
              <span className="text-[#64748B] font-mono text-[11px]">08:02 AM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="px-7 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-xs text-[#64748B]">
        <span>Enterprise SLA 99.99% · 256-Bit TLS Encryption In Transit · AES-256 At Rest</span>
        <span className="text-[#2563EB] font-bold">VPC Deployment Ready</span>
      </div>
    </div>
  );
}

// 15. Sales Teams (Field CRM Pipeline & Attribution)
function VisualSalesTeams() {
  return (
    <div
      id="visual-sales-teams"
      className="w-[880px] h-[560px] bg-white flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      {/* Top Header */}
      <div className="px-7 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
            <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
            <span className="w-3 h-3 rounded-full bg-[#10B981]" />
          </div>
          <div className="h-4 w-px bg-slate-300" />
          <h3 className="text-sm font-bold text-[#0F172A]">Field Sales CRM Sync · TechCrunch Disrupt 2026 (Day 2)</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#2563EB] bg-[#EFF6FF] px-2.5 py-1 rounded-md border border-blue-200">
            <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse" />
            <span>Salesforce & HubSpot Live</span>
          </span>
        </div>
      </div>

      {/* Sales Telemetry Bar */}
      <div className="grid grid-cols-4 gap-4 px-7 pt-4">
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Event Leads Captured</span>
          <p className="text-2xl font-black text-[#0F172A]">184 Leads</p>
          <span className="text-[10px] text-[#059669] font-bold">+42% vs goal</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Verified Decision Makers</span>
          <p className="text-2xl font-black text-[#2563EB]">68 VP/C-Level</p>
          <span className="text-[10px] text-[#059669] font-bold">74% Target Accounts</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Meetings Booked On Spot</span>
          <p className="text-2xl font-black text-[#059669]">32 Demos</p>
          <span className="text-[10px] text-[#64748B] font-bold">Direct Cal.com sync</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Attributed Pipeline</span>
          <p className="text-2xl font-black text-[#0F172A]">$1.85M</p>
          <span className="text-[10px] text-[#059669] font-bold">Tracked via Rep NFC</span>
        </div>
      </div>

      {/* Two Column Layout: Leads on Left, Rep Leaderboard on Right */}
      <div className="grid grid-cols-12 gap-5 px-7 py-2 flex-1 items-stretch">
        {/* Left Column: Recent Captured Prospects */}
        <div className="col-span-8 space-y-2">
          <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider block">Recent Field Exchanges</span>
          <div className="space-y-2">
            {[
              { name: 'Elena Rostova', role: 'VP Product @ Horizon Tech', rep: 'Rep: Jordan Lee', method: 'NFC Card Tap', time: '4m ago', status: 'Synced to Salesforce' },
              { name: 'David Chen', role: 'VP Engineering @ Nova Robotics', rep: 'Rep: Jordan Lee', method: 'Dynamic QR Badge', time: '18m ago', status: 'Synced to HubSpot' },
              { name: 'Marcus Vance', role: 'Chief Architect @ Vector Labs', rep: 'Rep: Maya Patel', method: 'vCard 1-Tap Save', time: '35m ago', status: 'Meeting Booked' },
            ].map((lead, i) => (
              <div key={i} className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between items-center shadow-2xs hover:bg-white transition-colors">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-xs text-[#0F172A]">{lead.name}</p>
                    <span className="text-[11px] text-[#64748B]">{lead.role}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-[#64748B]">
                    <span className="px-1.5 py-0.5 rounded bg-white border border-[#CBD5E1] font-semibold">{lead.method}</span>
                    <span>·</span>
                    <span>{lead.time}</span>
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-[10px]">
                    {lead.rep}
                  </span>
                  <p className="text-[10px] text-[#059669] font-bold flex items-center justify-end gap-1">
                    <CheckCircle2 size={12} />
                    <span>{lead.status}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Rep Leaderboard */}
        <div className="col-span-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex flex-col justify-between shadow-2xs">
          <div className="space-y-3">
            <span className="text-[11px] font-bold text-[#0F172A] uppercase tracking-wider block">Rep Leaderboard</span>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-[#0F172A]">Jordan Lee</p>
                  <p className="text-[10px] text-[#64748B]">Enterprise AE</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-[#2563EB]">52 leads</p>
                  <p className="text-[10px] text-[#059669] font-bold">$620k</p>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-[#0F172A]">Maya Patel</p>
                  <p className="text-[10px] text-[#64748B]">Strategic Sales</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-[#2563EB]">44 leads</p>
                  <p className="text-[10px] text-[#059669] font-bold">$510k</p>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-[#0F172A]">Alex Morgan</p>
                  <p className="text-[10px] text-[#64748B]">Solutions Director</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-[#2563EB]">38 leads</p>
                  <p className="text-[10px] text-[#059669] font-bold">$410k</p>
                </div>
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-[#E2E8F0] text-[10px] text-[#64748B] text-center font-medium">
            96% follow-up SLA achieved in 24 hrs
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="px-7 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-xs text-[#64748B]">
        <span>Two-way contact exchange: prospects tap once to submit details directly into your CRM.</span>
        <span className="text-[#2563EB] font-bold">1-Click Hubspot / Salesforce Export</span>
      </div>
    </div>
  );
}

// 16. Recruiters (Candidate Capture & Talent Pipeline)
function VisualRecruiters() {
  return (
    <div
      id="visual-recruiters-and-networking"
      className="w-[880px] h-[560px] bg-white flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      {/* Top Header */}
      <div className="px-7 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
            <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
            <span className="w-3 h-3 rounded-full bg-[#10B981]" />
          </div>
          <div className="h-4 w-px bg-slate-300" />
          <h3 className="text-sm font-bold text-[#0F172A]">Candidate Networking & Talent Pipeline · MIT & Grace Hopper Fair</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-md border border-emerald-200">
            Greenhouse & Lever Ready
          </span>
          <button className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold">
            Sync to ATS
          </button>
        </div>
      </div>

      {/* Telemetry Row */}
      <div className="grid grid-cols-4 gap-4 px-7 pt-4">
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Resumes Exchanged</span>
          <p className="text-xl font-black text-[#0F172A]">86 Candidates</p>
          <span className="text-[10px] text-[#059669] font-bold">1-Tap Portfolios</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Top Requisitions</span>
          <p className="text-xl font-black text-[#2563EB]">Staff Frontend & AI</p>
          <span className="text-[10px] text-[#64748B] font-bold">Senior Roles</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Screening Booked</span>
          <p className="text-xl font-black text-[#059669]">28 Screens</p>
          <span className="text-[10px] text-[#059669] font-bold">Direct Cal.com</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase">Talent Retention</span>
          <p className="text-xl font-black text-[#0F172A]">94% Follow-up</p>
          <span className="text-[10px] text-[#059669] font-bold">Within 24 hrs</span>
        </div>
      </div>

      {/* Candidate Cards Grid */}
      <div className="grid grid-cols-2 gap-5 px-7 py-2 flex-1 items-stretch">
        {[
          {
            name: 'Liam O’Connor',
            title: 'Staff Frontend Engineer · React & WebGL',
            notes: 'Strong portfolio in WebGL and performance architecture. Reviewed live at booth.',
            req: 'Req #104: Senior UI Architect',
            status: 'Technical Screen Booked',
            img: '/marketing/assets/david.jpg',
          },
          {
            name: 'Sofia Chen',
            title: 'Lead Product Designer · Systems & Motion',
            notes: 'Exceptional systems thinking. Shared private Figma prototypes via reciprocal link.',
            req: 'Req #112: Staff Design Lead',
            status: 'Saved to Talent Pool',
            img: '/marketing/assets/sophie.jpg',
          },
        ].map((c, i) => (
          <div key={i} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5 flex flex-col justify-between shadow-2xs hover:bg-white transition-colors">
            <div>
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200">
                    <img src={c.img} alt={c.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{c.name}</p>
                    <p className="text-xs text-[#2563EB] font-bold">{c.title}</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold bg-[#EFF6FF] text-[#2563EB] px-2 py-0.5 rounded">
                  {c.req}
                </span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-[#E2E8F0] text-xs text-[#334155] mt-2.5">
                <span className="text-[10px] font-bold text-[#64748B] uppercase block mb-0.5">Recruiter Notes:</span>
                {c.notes}
              </div>
            </div>
            <div className="flex justify-between items-center pt-1 text-xs">
              <span className="text-[#059669] font-bold text-xs flex items-center gap-1">
                <CheckCircle2 size={14} />
                <span>{c.status}</span>
              </span>
              <button className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold">
                Schedule Interview
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-7 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-xs text-[#64748B]">
        <span>Reciprocal contact exchange: candidates submit portfolio and details in 1 tap directly to your workspace.</span>
        <span className="text-[#059669] font-bold flex items-center gap-1"><CheckCircle2 size={13} /> ATS Ready</span>
      </div>
    </div>
  );
}

export default function MarketingVisualCapture() {
  const params = new URLSearchParams(window.location.search);
  const selected = params.get('target');
  const isCapture = params.get('capture') === '1';

  // Dedicated Capture Mode: 0px margin, 0px padding, no header, pixel-perfect edge-to-edge
  if (isCapture && selected) {
    return (
      <div className="m-0 p-0 overflow-hidden bg-transparent select-none">
        {/* Legibility: these mockups display at roughly half their design width, so small type is bumped up. */}
        <style>{`
          [id^="visual-"] .text-\\[9px\\], [id^="visual-"] .text-\\[10px\\] { font-size: 12px !important; line-height: 1.25 !important; }
          [id^="visual-"] .text-\\[11px\\], [id^="visual-"] .text-xs { font-size: 13px !important; line-height: 1.3 !important; }
          [id^="visual-"] .text-sm { font-size: 15px !important; }
          [id^="visual-"] .text-xl { font-size: 20px !important; }
          [id^="visual-"] .text-2xl { font-size: 28px !important; }
          [id^="visual-"] button { white-space: nowrap; flex-shrink: 0; }
          [id^="visual-"] h3 { font-size: 14px; }
        `}</style>
        {selected === 'digital-business-cards' && <VisualDigitalBusinessCards />}
        {selected === 'qr-business-cards' && <VisualQrBusinessCards />}
        {selected === 'nfc-business-cards' && <VisualNfcBusinessCards />}
        {selected === 'email-signatures' && <VisualEmailSignatures />}
        {selected === 'virtual-backgrounds' && <VisualVirtualBackgrounds />}
        {selected === 'digital-wallet' && <VisualDigitalWallet />}
        {selected === 'contact-management' && <VisualContactManagement />}
        {selected === 'lead-capture' && <VisualLeadCapture />}
        {selected === 'analytics' && <VisualAnalytics />}
        {selected === 'individuals' && <VisualIndividuals />}
        {selected === 'freelancers' && <VisualFreelancers />}
        {selected === 'small-business' && <VisualSmallBusiness />}
        {selected === 'teams' && <VisualTeams />}
        {selected === 'enterprise' && <VisualEnterprise />}
        {selected === 'sales-teams' && <VisualSalesTeams />}
        {selected === 'recruiters-and-networking' && <VisualRecruiters />}
      </div>
    );
  }

  // Developer Visual Gallery Mode
  return (
    <div className="bg-[#0B0F19] min-h-screen p-8 text-white font-sans antialiased">
      <header className="max-w-6xl mx-auto mb-8 border-b border-gray-800 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] animate-pulse" />
            Marketing Product Visual Studio
          </h1>
          <p className="text-xs text-gray-400">16 High-Precision 2x Retina Product Visuals</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <a href="/__visual-capture" className="px-2.5 py-1 rounded bg-gray-800 text-xs font-semibold">All Visuals</a>
          {VISUAL_ITEMS.map((item) => (
            <a key={item.id} href={`/__visual-capture?target=${item.id}`} className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-[11px]">
              {item.id}
            </a>
          ))}
        </div>
      </header>

      <main className="space-y-16 max-w-7xl mx-auto flex flex-col items-center">
        {(!selected || selected === 'digital-business-cards') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">digital-business-card.webp (480×740)</h2>
            <VisualDigitalBusinessCards />
          </div>
        )}
        {(!selected || selected === 'qr-business-cards') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">qr-business-card.webp (840×560)</h2>
            <VisualQrBusinessCards />
          </div>
        )}
        {(!selected || selected === 'nfc-business-cards') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">nfc-tap.webp (840×560)</h2>
            <VisualNfcBusinessCards />
          </div>
        )}
        {(!selected || selected === 'email-signatures') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">email-signature.webp (860×560)</h2>
            <VisualEmailSignatures />
          </div>
        )}
        {(!selected || selected === 'virtual-backgrounds') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">virtual-background.webp (880×520)</h2>
            <VisualVirtualBackgrounds />
          </div>
        )}
        {(!selected || selected === 'digital-wallet') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">digital-wallet-badge.webp (480×740)</h2>
            <VisualDigitalWallet />
          </div>
        )}
        {(!selected || selected === 'contact-management') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">contact-directory.webp (880×560)</h2>
            <VisualContactManagement />
          </div>
        )}
        {(!selected || selected === 'lead-capture') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">lead-capture-flow.webp (880×560)</h2>
            <VisualLeadCapture />
          </div>
        )}
        {(!selected || selected === 'analytics') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">analytics-dashboard.webp (880×560)</h2>
            <VisualAnalytics />
          </div>
        )}
        {(!selected || selected === 'individuals') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">individual-card-share.webp (480×740)</h2>
            <VisualIndividuals />
          </div>
        )}
        {(!selected || selected === 'freelancers') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">freelancer-portfolio-card.webp (480×740)</h2>
            <VisualFreelancers />
          </div>
        )}
        {(!selected || selected === 'small-business') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">small-business-workspace.webp (880×560)</h2>
            <VisualSmallBusiness />
          </div>
        )}
        {(!selected || selected === 'teams') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">teams-card-grid.webp (880×560)</h2>
            <VisualTeams />
          </div>
        )}
        {(!selected || selected === 'enterprise') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">enterprise-admin-console.webp (880×560)</h2>
            <VisualEnterprise />
          </div>
        )}
        {(!selected || selected === 'sales-teams') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">sales-pipeline-leads.webp (880×560)</h2>
            <VisualSalesTeams />
          </div>
        )}
        {(!selected || selected === 'recruiters-and-networking') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">recruiter-candidate-view.webp (880×560)</h2>
            <VisualRecruiters />
          </div>
        )}
      </main>
    </div>
  );
}
