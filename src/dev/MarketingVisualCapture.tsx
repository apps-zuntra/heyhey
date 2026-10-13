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
  Sparkles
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

const QrGraphic: React.FC<{ size?: number; className?: string }> = ({ size = 160, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
    <rect width="100" height="100" fill="#FFFFFF" rx="8" />
    <rect x="8" y="8" width="24" height="24" rx="4" fill="#000000" />
    <rect x="12" y="12" width="16" height="16" rx="2" fill="#FFFFFF" />
    <rect x="16" y="16" width="8" height="8" rx="1" fill="#000000" />

    <rect x="68" y="8" width="24" height="24" rx="4" fill="#000000" />
    <rect x="72" y="12" width="16" height="16" rx="2" fill="#FFFFFF" />
    <rect x="76" y="16" width="8" height="8" rx="1" fill="#000000" />

    <rect x="8" y="68" width="24" height="24" rx="4" fill="#000000" />
    <rect x="12" y="72" width="16" height="16" rx="2" fill="#FFFFFF" />
    <rect x="16" y="76" width="8" height="8" rx="1" fill="#000000" />

    <rect x="36" y="12" width="6" height="6" fill="#000000" />
    <rect x="46" y="12" width="6" height="6" fill="#000000" />
    <rect x="56" y="12" width="6" height="6" fill="#000000" />

    <rect x="12" y="36" width="6" height="6" fill="#000000" />
    <rect x="12" y="46" width="6" height="6" fill="#000000" />
    <rect x="12" y="56" width="6" height="6" fill="#000000" />

    <rect x="36" y="36" width="8" height="8" fill="#000000" />
    <rect x="48" y="36" width="8" height="8" fill="#000000" />
    <rect x="60" y="36" width="6" height="6" fill="#000000" />
    <rect x="36" y="48" width="8" height="8" fill="#000000" />
    <rect x="48" y="48" width="8" height="8" rx="2" fill="#2563EB" />
    <rect x="60" y="48" width="6" height="6" fill="#000000" />
    <rect x="36" y="60" width="8" height="8" fill="#000000" />
    <rect x="46" y="60" width="8" height="8" fill="#000000" />
    <rect x="58" y="60" width="8" height="8" fill="#000000" />

    <rect x="70" y="70" width="18" height="18" rx="3" fill="#000000" />
    <rect x="74" y="74" width="10" height="10" fill="#FFFFFF" />
    <rect x="77" y="77" width="4" height="4" fill="#000000" />

    <rect x="36" y="74" width="6" height="6" fill="#000000" />
    <rect x="46" y="74" width="6" height="6" fill="#000000" />
    <rect x="56" y="74" width="6" height="6" fill="#000000" />
    <rect x="74" y="36" width="6" height="6" fill="#000000" />
    <rect x="84" y="46" width="6" height="6" fill="#000000" />
    <rect x="74" y="56" width="6" height="6" fill="#000000" />
  </svg>
);

export default function MarketingVisualCapture() {
  const selected = new URLSearchParams(window.location.search).get('target');

  return (
    <div className="bg-[#111827] min-h-screen p-8 text-white font-sans">
      <header className="max-w-6xl mx-auto mb-8 border-b border-gray-800 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">Marketing Product Visual Capture Harness</h1>
          <p className="text-xs text-gray-400">16 Full-Bleed Edge-to-Edge Interfaces (Zero Blank Margins)</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <a href="/__visual-capture" className="px-2 py-1 rounded bg-gray-800 text-xs">All Visuals</a>
          {VISUAL_ITEMS.map((item) => (
            <a key={item.id} href={`/__visual-capture?target=${item.id}`} className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-[11px]">
              {item.id}
            </a>
          ))}
        </div>
      </header>

      <main className="space-y-16 max-w-7xl mx-auto flex flex-col items-center">
        {/* 1. /digital-business-cards - 100% Edge-to-Edge Phone UI */}
        {(!selected || selected === 'digital-business-cards') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">digital-business-card.webp (480×740)</h2>
            <div
              id="visual-digital-business-cards"
              className="w-[480px] h-[740px] bg-white flex flex-col justify-between overflow-hidden"
            >
              {/* Phone Header Bar */}
              <div className="pt-3 px-6 flex justify-between items-center text-xs font-semibold text-[#0F172A] border-b border-[#F1F5F9] pb-2">
                <span>9:41</span>
                <div className="w-20 h-3.5 bg-[#0F172A] rounded-full mx-auto" />
                <span className="font-mono text-[10px]">5G 100%</span>
              </div>

              {/* Main Card Content */}
              <div className="p-6 space-y-5 text-[#0F172A] flex-1 flex flex-col justify-between">
                <div>
                  {/* Cover & Avatar */}
                  <div className="relative">
                    <div className="h-28 rounded-2xl bg-gradient-to-r from-[#1E293B] to-[#334155] p-3.5 text-white flex justify-between items-start">
                      <span className="text-[10px] font-mono tracking-widest uppercase bg-white/20 px-2.5 py-1 rounded-md font-bold">Zuntra Verified</span>
                      <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">Z</div>
                    </div>
                    <div className="w-20 h-20 rounded-full border-4 border-white bg-[#D6F279] text-[#1E293B] font-bold text-2xl flex items-center justify-center shadow-md absolute -bottom-10 left-4">
                      ER
                    </div>
                  </div>

                  <div className="pt-8 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">Elena Rostova</h3>
                      <CheckCircle2 size={20} className="text-[#2563EB]" />
                    </div>
                    <p className="text-sm font-bold text-[#2563EB]">VP of Product & Strategic Growth</p>
                    <p className="text-xs text-[#64748B]">Horizon Technologies · Zurich & London</p>
                  </div>
                </div>

                {/* Primary 1-Tap Save Action */}
                <div className="space-y-1.5">
                  <button className="w-full py-4 px-6 rounded-2xl bg-[#0F172A] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-lg">
                    <Download size={20} className="text-[#D6F279]" />
                    <span>Save Contact (vCard)</span>
                  </button>
                  <p className="text-xs text-center text-[#64748B] font-medium">Saves directly into Apple & Google Contacts · 1 Tap</p>
                </div>

                {/* Contact Channels Grid */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 text-center shadow-xs">
                    <Phone size={18} className="text-[#2563EB]" />
                    <span className="text-xs font-bold text-[#334155]">Call</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 text-center shadow-xs">
                    <Mail size={18} className="text-[#2563EB]" />
                    <span className="text-xs font-bold text-[#334155]">Email</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 text-center shadow-xs">
                    <Globe size={18} className="text-[#2563EB]" />
                    <span className="text-xs font-bold text-[#334155]">Website</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col items-center gap-1 text-center shadow-xs">
                    <Share2 size={18} className="text-[#2563EB]" />
                    <span className="text-xs font-bold text-[#334155]">Share</span>
                  </div>
                </div>

                {/* Bio & Details */}
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 text-xs text-[#334155]">
                  <p className="font-bold text-xs text-[#0F172A]">About Elena</p>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Leading enterprise product and identity protocols. Connecting executive networks worldwide.
                  </p>
                </div>

                {/* Home Indicator Bar */}
                <div className="w-32 h-1 bg-[#CBD5E1] rounded-full mx-auto" />
              </div>
            </div>
          </div>
        )}

        {/* 2. /qr-business-cards - Edge-to-Edge QR Badge */}
        {(!selected || selected === 'qr-business-cards') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">qr-business-card.webp (840×560)</h2>
            <div
              id="visual-qr-business-cards"
              className="w-[840px] h-[560px] bg-white p-10 flex items-center gap-10 overflow-hidden"
            >
              <div className="space-y-5 flex-1 text-[#0F172A]">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-xs font-bold">
                  <QrCode size={16} />
                  <span>Dynamic Scan Target · Over-The-Air</span>
                </div>
                <h3 className="text-3xl font-extrabold tracking-tight">Camera-Ready QR Badge</h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Engineered with maximum contrast ratio for instant camera lock in low light, auditorium stages, or screen glare.
                </p>
                <div className="space-y-2.5 pt-1 text-sm font-semibold text-[#334155]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-[#2563EB]" />
                    <span>Sub-second camera autofocus recognition</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-[#2563EB]" />
                    <span>Dynamic URL routing — updates live anytime</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-[#2563EB]" />
                    <span>Export high-resolution SVG & 300 DPI PNG</span>
                  </div>
                </div>
                <div className="pt-2 flex items-center gap-3">
                  <span className="px-4 py-2 rounded-xl bg-[#F1F5F9] text-xs font-mono font-bold text-[#0F172A] border border-[#CBD5E1]">
                    zuntra.cards/marcus
                  </span>
                  <span className="text-xs font-semibold text-[#10B981] flex items-center gap-1">
                    <Sparkles size={14} /> Always Live
                  </span>
                </div>
              </div>

              <div className="p-8 bg-[#0F172A] rounded-3xl flex flex-col items-center gap-4 text-white shadow-2xl shrink-0">
                <div className="p-3 bg-white rounded-2xl shadow-inner">
                  <QrGraphic size={220} />
                </div>
                <div className="text-center space-y-0.5">
                  <p className="text-base font-bold">Marcus Vance</p>
                  <p className="text-xs text-gray-400">Head of Systems Architecture</p>
                </div>
                <span className="text-xs font-mono uppercase tracking-widest text-[#D6F279] font-bold">Point camera to save</span>
              </div>
            </div>
          </div>
        )}

        {/* 3. /nfc-business-cards - Edge-to-Edge Hardware Tap */}
        {(!selected || selected === 'nfc-business-cards') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">nfc-tap.webp (840×560)</h2>
            <div
              id="visual-nfc-business-cards"
              className="w-[840px] h-[560px] bg-white p-8 flex items-center justify-between relative overflow-hidden"
            >
              {/* Matte Black NFC Card */}
              <div className="w-[420px] h-[260px] bg-[#0F172A] rounded-3xl shadow-2xl border-2 border-gray-700 p-7 flex flex-col justify-between -rotate-6 z-20">
                <div className="flex justify-between items-start">
                  <div className="w-11 h-11 rounded-xl bg-[#D6F279] text-[#0F172A] flex items-center justify-center font-bold text-xl">Z</div>
                  <Wifi size={32} className="text-[#D6F279]" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-mono uppercase tracking-widest text-gray-400 font-semibold">Contactless Smart Card</p>
                  <p className="text-2xl font-bold text-white">Alex Morgan</p>
                  <p className="text-xs text-gray-300">NTAG216 Protocol Verified</p>
                </div>
              </div>

              {/* Smartphone Receiver */}
              <div className="w-[380px] h-[500px] bg-[#F8FAFC] rounded-[36px] shadow-2xl border-2 border-[#0F172A] p-6 flex flex-col justify-between z-10">
                <div className="w-20 h-2 bg-[#CBD5E1] rounded-full mx-auto" />

                <div className="p-5 rounded-2xl bg-[#0F172A] text-white shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wifi size={20} className="text-[#D6F279]" />
                      <span className="text-sm font-bold">NFC Card Detected</span>
                    </div>
                    <span className="text-xs text-gray-400 font-mono">now</span>
                  </div>
                  <p className="text-sm text-gray-200 font-medium">Open Alex Morgan's Card in Mobile Browser</p>
                  <div className="w-full py-3 rounded-xl bg-[#2563EB] text-center text-sm font-bold text-white shadow-md">
                    View Profile & Save Contact
                  </div>
                </div>

                <div className="text-center space-y-1 text-[#475569]">
                  <p className="text-sm font-bold text-[#0F172A]">Instant Contact Share</p>
                  <p className="text-xs">Zero apps required for recipient phone</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. /email-signatures - Edge-to-Edge Email Client */}
        {(!selected || selected === 'email-signatures') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">email-signature.webp (860×560)</h2>
            <div
              id="visual-email-signatures"
              className="w-[860px] h-[560px] bg-white flex flex-col overflow-hidden"
            >
              <div className="bg-[#F8FAFC] border-b border-[#E2E8F0] px-5 py-3.5 flex items-center justify-between">
                <div className="flex gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#EF4444]" />
                  <span className="w-3.5 h-3.5 rounded-full bg-[#F59E0B]" />
                  <span className="w-3.5 h-3.5 rounded-full bg-[#10B981]" />
                </div>
                <span className="text-xs font-bold text-[#475569]">New Message — Client Follow Up</span>
                <div className="w-10" />
              </div>

              <div className="p-8 space-y-5 text-sm text-[#334155] flex-1 flex flex-col justify-between">
                <div className="space-y-2 border-b border-[#F1F5F9] pb-4">
                  <p><span className="text-[#94A3B8] font-bold">To:</span> partner@acmecorp.com</p>
                  <p><span className="text-[#94A3B8] font-bold">Subject:</span> Partnership Overview & Next Steps</p>
                </div>

                <p className="leading-relaxed text-sm">
                  Hi Sarah,<br /><br />
                  It was wonderful connecting earlier today. Attached are the architectural specs we discussed. Feel free to save my details directly below or book a follow-up session.
                </p>

                <div className="pt-6 border-t-2 border-[#E2E8F0] flex items-center gap-7">
                  <div className="w-20 h-20 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
                    JS
                  </div>
                  <div className="border-l-3 border-[#D6F279] pl-5 space-y-1 flex-1">
                    <p className="text-lg font-bold text-[#0F172A]">James Sullivan</p>
                    <p className="text-sm font-semibold text-[#2563EB]">Lead Integration Engineer · Zuntra</p>
                    <p className="text-xs text-[#64748B]">+1 (555) 234-8901 · james@zuntra.cards</p>
                    <div className="flex items-center gap-4 pt-1 text-xs font-bold">
                      <span className="text-[#2563EB] underline">zuntra.cards/james</span>
                      <span className="text-[#0F172A] bg-[#EFF6FF] px-2.5 py-1 rounded-md">Book 15-min Call</span>
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl flex flex-col items-center gap-1 shrink-0">
                    <QrGraphic size={76} />
                    <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold">Scan Contact</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. /virtual-backgrounds - Edge-to-Edge Meeting Canvas */}
        {(!selected || selected === 'virtual-backgrounds') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">virtual-background.webp (880×520)</h2>
            <div
              id="visual-virtual-backgrounds"
              className="w-[880px] h-[520px] bg-[#0F172A] flex flex-col justify-between relative overflow-hidden"
            >
              <div className="p-4 flex justify-between items-center bg-black/50 backdrop-blur z-20">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#10B981] animate-pulse" />
                  <span className="text-sm font-bold text-white">Q4 Strategy Review (42 Attendees)</span>
                </div>
                <span className="text-xs font-mono text-gray-300 font-semibold">1080p HD Studio Stream</span>
              </div>

              <div className="absolute left-1/4 bottom-12 w-80 h-96 rounded-t-full bg-white/5 border border-white/10 flex items-center justify-center">
                <span className="text-sm text-white/50 font-mono font-medium">Presenter Silhouette Safe Zone</span>
              </div>

              <div className="absolute top-16 right-8 p-5 bg-white/95 backdrop-blur rounded-2xl shadow-2xl flex items-center gap-4 border border-white z-20">
                <div className="p-1.5 bg-white rounded-xl shadow-sm">
                  <QrGraphic size={100} />
                </div>
                <div className="space-y-1 text-[#0F172A]">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded">Scan to Connect</span>
                  <p className="text-sm font-bold">Elena Brooks</p>
                  <p className="text-xs text-[#64748B]">Managing Director</p>
                  <p className="text-xs text-[#2563EB] font-mono">zuntra.cards/elena</p>
                </div>
              </div>

              <div className="p-4 bg-black/70 backdrop-blur flex justify-center items-center gap-5 text-white text-xs font-semibold z-20">
                <span className="px-4 py-1.5 rounded-full bg-gray-800">Mute</span>
                <span className="px-4 py-1.5 rounded-full bg-gray-800">Stop Video</span>
                <span className="px-4 py-1.5 rounded-full bg-[#2563EB] font-bold">Virtual Background Active</span>
                <span className="px-4 py-1.5 rounded-full bg-red-600">Leave</span>
              </div>
            </div>
          </div>
        )}

        {/* 6. /digital-wallet - Edge-to-Edge Wallet Pass */}
        {(!selected || selected === 'digital-wallet') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">digital-wallet-badge.webp (480×740)</h2>
            <div
              id="visual-digital-wallet"
              className="w-[480px] h-[740px] bg-[#0F172A] p-7 text-white flex flex-col justify-between overflow-hidden"
            >
              <div className="text-center space-y-1 pt-1">
                <p className="text-sm text-gray-400 font-medium">Tuesday, October 14</p>
                <p className="text-6xl font-light tracking-tight">09:41</p>
              </div>

              <div className="bg-white text-[#0F172A] rounded-3xl p-6 shadow-2xl space-y-4 my-auto">
                <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold">Z</div>
                    <span className="text-sm font-bold tracking-tight">Zuntra Identity Pass</span>
                  </div>
                  <span className="text-xs font-mono text-[#10B981] bg-[#ECFDF5] px-2.5 py-1 rounded font-bold">Offline Ready</span>
                </div>

                <div className="flex justify-center p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0]">
                  <QrGraphic size={200} />
                </div>

                <div className="text-center space-y-1">
                  <p className="text-lg font-bold text-[#0F172A]">David Chen</p>
                  <p className="text-sm text-[#2563EB] font-semibold">VP Technology · Apex Ventures</p>
                  <p className="text-xs text-[#64748B]">Scan with camera to save contact instantly</p>
                </div>
              </div>

              <div className="text-center pb-1">
                <span className="text-xs text-gray-300 bg-white/10 px-5 py-2 rounded-full backdrop-blur font-medium">
                  Double-click side button to open
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 7. /contact-management - Edge-to-Edge Contact Directory */}
        {(!selected || selected === 'contact-management') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">contact-directory.webp (880×560)</h2>
            <div
              id="visual-contact-management"
              className="w-[880px] h-[560px] bg-white flex flex-col justify-between overflow-hidden"
            >
              <div className="p-6 border-b border-[#E2E8F0] flex justify-between items-center bg-[#F8FAFC]">
                <div>
                  <h3 className="text-xl font-bold text-[#0F172A]">Workspace Contact Directory</h3>
                  <p className="text-xs text-[#64748B]">148 Captured Leads & Reciprocal Contact Exchanges</p>
                </div>
                <div className="flex gap-2.5">
                  <button className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#334155] flex items-center gap-2 bg-white">
                    <Filter size={15} /> Filter
                  </button>
                  <button className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-bold flex items-center gap-2 shadow-sm">
                    <FileSpreadsheet size={15} /> Export CSV / vCard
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
                  { name: 'Sarah Jenkins', role: 'Head of Growth', company: 'Starlight Capital', source: 'Web Summit NFC Tap', status: 'Followed Up' },
                  { name: 'David Chen', role: 'VP Engineering', company: 'Nova Robotics', source: 'Direct QR Scan', status: 'New Lead' },
                  { name: 'Maya Patel', role: 'Creative Director', company: 'Studio Monochrome', source: 'Email Signature', status: 'Meeting Booked' },
                  { name: 'Marcus Vance', role: 'Chief Architect', company: 'Vector Labs', source: 'Virtual Background', status: 'Qualified' },
                  { name: 'Liam O’Connor', role: 'Product Lead', company: 'Apex Global', source: 'Direct Profile Link', status: 'New Lead' },
                ].map((c, i) => (
                  <div key={i} className="grid grid-cols-12 px-6 py-3.5 items-center hover:bg-[#F8FAFC]">
                    <div className="col-span-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold flex items-center justify-center text-xs">
                        {c.name.split(' ').map(p => p[0]).join('')}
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
          </div>
        )}

        {/* 8. /lead-capture - Edge-to-Edge Lead Flow */}
        {(!selected || selected === 'lead-capture') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">lead-capture-flow.webp (880×560)</h2>
            <div
              id="visual-lead-capture"
              className="w-[880px] h-[560px] bg-white p-8 flex items-center justify-between gap-6 overflow-hidden"
            >
              {/* Step 1: Exchange Modal */}
              <div className="w-[410px] bg-[#F8FAFC] rounded-2xl p-6 border border-[#E2E8F0] space-y-4">
                <div className="border-b border-[#E2E8F0] pb-3">
                  <span className="text-xs font-mono uppercase tracking-wider font-bold text-[#2563EB] bg-[#EFF6FF] px-2.5 py-1 rounded">Step 1 · Reciprocal Form</span>
                  <h4 className="text-lg font-bold text-[#0F172A] mt-2">Connect with Elena</h4>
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
                  <button className="w-full py-3.5 rounded-xl bg-[#2563EB] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md">
                    <span>Send Contact Details</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              {/* Connecting Sync Indicator */}
              <div className="flex flex-col items-center gap-2 text-[#2563EB] shrink-0">
                <span className="text-xs font-mono font-bold uppercase tracking-wider bg-white px-3 py-1.5 rounded-full shadow-md border border-[#E2E8F0]">Instant Sync</span>
                <div className="w-10 h-1 bg-gradient-to-r from-[#2563EB] to-[#10B981] rounded-full" />
              </div>

              {/* Step 2: Arriving in Workspace Inbox */}
              <div className="w-[410px] bg-[#F8FAFC] rounded-2xl p-6 border border-[#E2E8F0] space-y-4">
                <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider font-bold text-[#10B981] bg-[#ECFDF5] px-2.5 py-1 rounded">Step 2 · CRM Inbox</span>
                    <h4 className="text-lg font-bold text-[#0F172A] mt-2">New Lead Received</h4>
                  </div>
                  <span className="text-xs text-[#10B981] font-bold flex items-center gap-1"><CheckCircle2 size={16} /> Verified</span>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#1E293B] text-white font-bold flex items-center justify-center text-base">DC</div>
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
          </div>
        )}

        {/* 9. /analytics - Edge-to-Edge Analytics Dashboard */}
        {(!selected || selected === 'analytics') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">analytics-dashboard.webp (880×560)</h2>
            <div
              id="visual-analytics"
              className="w-[880px] h-[560px] bg-white p-8 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-4">
                <div>
                  <h3 className="text-2xl font-extrabold text-[#0F172A]">Card Telemetry & Engagement</h3>
                  <p className="text-xs text-[#64748B]">Real-time engagement telemetry across team cards and channels</p>
                </div>
                <div className="flex gap-2">
                  <span className="px-4 py-1.5 rounded-xl bg-[#F1F5F9] text-xs font-bold text-[#0F172A] border border-[#CBD5E1]">Last 30 Days</span>
                </div>
              </div>

              {/* 4 Stat Cards */}
              <div className="grid grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-xs">
                  <span className="text-xs font-bold text-[#64748B] uppercase">Total Views</span>
                  <p className="text-3xl font-black text-[#0F172A]">3,482</p>
                  <span className="text-xs text-[#10B981] font-bold flex items-center gap-1"><TrendingUp size={14} /> +24% vs last mo</span>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-xs">
                  <span className="text-xs font-bold text-[#64748B] uppercase">QR Scans</span>
                  <p className="text-3xl font-black text-[#2563EB]">1,894</p>
                  <span className="text-xs text-[#10B981] font-bold flex items-center gap-1"><TrendingUp size={14} /> +18% active</span>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-xs">
                  <span className="text-xs font-bold text-[#64748B] uppercase">vCard Saves</span>
                  <p className="text-3xl font-black text-[#0F172A]">842</p>
                  <span className="text-xs text-[#10B981] font-bold flex items-center gap-1"><TrendingUp size={14} /> 1-tap exports</span>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-xs">
                  <span className="text-xs font-bold text-[#64748B] uppercase">Save Conversion</span>
                  <p className="text-3xl font-black text-[#059669]">24.2%</p>
                  <span className="text-xs text-[#64748B] font-bold">3.4× vs paper cards</span>
                </div>
              </div>

              {/* Area Chart */}
              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-[#0F172A]">Daily Scans & vCard Downloads</span>
                  <div className="flex gap-4 text-xs font-bold">
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#2563EB]" /> QR Scans</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#84CC16]" /> vCard Saves</span>
                  </div>
                </div>
                <svg className="w-full h-24" viewBox="0 0 800 120" fill="none">
                  <path d="M0,100 Q100,80 200,90 T400,50 T600,30 T800,20 L800,120 L0,120 Z" fill="#EFF6FF" />
                  <path d="M0,100 Q100,80 200,90 T400,50 T600,30 T800,20" stroke="#2563EB" strokeWidth="4" fill="none" />
                  <path d="M0,110 Q100,95 200,100 T400,75 T600,55 T800,45" stroke="#84CC16" strokeWidth="4" fill="none" />
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* 10. /individuals - Edge-to-Edge Phone UI */}
        {(!selected || selected === 'individuals') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">individual-card-share.webp (480×740)</h2>
            <div
              id="visual-individuals"
              className="w-[480px] h-[740px] bg-white p-7 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-3">
                <span className="text-sm font-bold text-[#0F172A]">Personal Identity Profile</span>
                <span className="text-xs font-mono text-[#2563EB] bg-[#EFF6FF] px-2.5 py-1 rounded font-bold">1 Active Profile</span>
              </div>

              <div className="text-center space-y-2 pt-2">
                <div className="w-24 h-24 rounded-full bg-[#1E293B] text-white font-bold text-3xl flex items-center justify-center mx-auto shadow-md">
                  SL
                </div>
                <h4 className="text-2xl font-bold text-[#0F172A]">Sophie Laurent</h4>
                <p className="text-sm font-semibold text-[#2563EB]">Independent Technology Advisor</p>
                <p className="text-xs text-[#64748B]">Paris & San Francisco</p>
              </div>

              <button className="w-full py-4 rounded-2xl bg-[#0F172A] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg">
                <Download size={18} className="text-[#D6F279]" /> Save Contact (vCard)
              </button>

              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
                <p className="text-xs font-bold text-[#0F172A]">Quick Share Sheet</p>
                <div className="grid grid-cols-3 gap-2.5 text-center text-xs font-bold text-[#334155]">
                  <div className="p-3 rounded-xl bg-white border border-[#E2E8F0] shadow-2xs">Dynamic QR</div>
                  <div className="p-3 rounded-xl bg-white border border-[#E2E8F0] shadow-2xs">Copy Link</div>
                  <div className="p-3 rounded-xl bg-white border border-[#E2E8F0] shadow-2xs">Send SMS</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#EFF6FF] text-[#2563EB] text-xs font-semibold text-center">
                Never run out of business cards at conferences.
              </div>
            </div>
          </div>
        )}

        {/* 11. /freelancers - Edge-to-Edge Phone UI */}
        {(!selected || selected === 'freelancers') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">freelancer-portfolio-card.webp (480×740)</h2>
            <div
              id="visual-freelancers"
              className="w-[480px] h-[740px] bg-white p-7 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-3">
                <span className="text-xs font-mono font-bold uppercase text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded">Available for Projects</span>
                <span className="text-xs font-bold text-[#0F172A]">Freelancer Card</span>
              </div>

              <div className="space-y-1">
                <h4 className="text-2xl font-bold text-[#0F172A]">Marcus Vance</h4>
                <p className="text-sm font-semibold text-[#2563EB]">Brand Identity & Senior UX Designer</p>
                <p className="text-xs text-[#64748B]">10+ Years · 40+ Shipped Products Worldwide</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button className="py-3.5 rounded-xl bg-[#0F172A] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md">
                  <Calendar size={16} className="text-[#D6F279]" /> Book Intro Call
                </button>
                <button className="py-3.5 rounded-xl border border-[#CBD5E1] text-[#0F172A] font-bold text-xs flex items-center justify-center gap-2 bg-white">
                  Save vCard
                </button>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                <p className="text-xs font-bold text-[#0F172A]">Featured Case Studies</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-2xs">
                    <div className="h-16 rounded-lg bg-[#E2E8F0] flex items-center justify-center text-xs text-gray-600 font-bold">Fintech Brand Kit</div>
                    <p className="text-xs font-bold text-[#0F172A]">Starlight Pay</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 shadow-2xs">
                    <div className="h-16 rounded-lg bg-[#E2E8F0] flex items-center justify-center text-xs text-gray-600 font-bold">Design System</div>
                    <p className="text-xs font-bold text-[#0F172A]">Orbit UI</p>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#ECFDF5] text-[#059669] text-xs font-semibold text-center">
                Direct booking integration via Cal.com
              </div>
            </div>
          </div>
        )}

        {/* 12. /small-business - Edge-to-Edge Hub */}
        {(!selected || selected === 'small-business') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">small-business-workspace.webp (880×560)</h2>
            <div
              id="visual-small-business"
              className="w-[880px] h-[560px] bg-white p-8 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-4">
                <div>
                  <h3 className="text-xl font-bold text-[#0F172A]">Apex Architectural Studio</h3>
                  <p className="text-xs text-[#64748B]">Small Business Hub · 6 Active Cards · Shared Palette (#355C48)</p>
                </div>
                <span className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-bold shadow-sm">Add Staff Card</span>
              </div>

              <div className="grid grid-cols-4 gap-4 flex-1 items-center">
                {[
                  { name: 'Arthur Pendelton', role: 'Principal Architect', initials: 'AP' },
                  { name: 'Claire Dubois', role: 'Design Director', initials: 'CD' },
                  { name: 'Liam Zhang', role: 'Project Manager', initials: 'LZ' },
                  { name: 'Sarah Miller', role: 'Client Relations', initials: 'SM' },
                ].map((m, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3 flex flex-col justify-between shadow-2xs h-full">
                    <div className="space-y-2">
                      <div className="h-14 rounded-xl bg-[#355C48] text-white p-2.5 flex justify-between items-start">
                        <span className="text-[10px] font-mono uppercase font-bold">Apex Studio</span>
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D6F279]" />
                      </div>
                      <div className="w-11 h-11 rounded-full border-2 border-white bg-[#0F172A] text-white font-bold text-xs flex items-center justify-center -mt-7 ml-2 shadow-sm">
                        {m.initials}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">{m.name}</p>
                        <p className="text-[11px] text-[#64748B]">{m.role}</p>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#E2E8F0] flex justify-between text-[11px] text-[#2563EB] font-bold">
                      <span>Active Card</span>
                      <span>QR Ready</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 13. /teams - Edge-to-Edge Team Directory */}
        {(!selected || selected === 'teams') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">teams-card-grid.webp (880×560)</h2>
            <div
              id="visual-teams"
              className="w-[880px] h-[560px] bg-white p-8 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-4">
                <div>
                  <h3 className="text-2xl font-bold text-[#0F172A]">Meridian Labs Workspace</h3>
                  <p className="text-xs text-[#64748B]">Centralized Management · 24 Employee Cards Active</p>
                </div>
                <div className="flex gap-2">
                  <span className="px-3.5 py-1.5 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#334155] bg-white">Departments (4)</span>
                  <span className="px-3.5 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold shadow-sm">Invite Member</span>
                </div>
              </div>

              <div className="flex gap-4 border-b border-[#F1F5F9] pb-2 text-xs font-bold text-[#64748B]">
                <span className="text-[#0F172A] border-b-2 border-[#0F172A] pb-2">All Cards (24)</span>
                <span className="pb-2">Leadership (4)</span>
                <span className="pb-2">Product & Engineering (12)</span>
                <span className="pb-2">Sales & Growth (8)</span>
              </div>

              <div className="divide-y divide-[#F1F5F9] text-sm text-[#334155] flex-1">
                {[
                  { name: 'Elena Brooks', role: 'Head of Product', dept: 'Leadership', views: '482 views', saves: '124 saves' },
                  { name: 'Marcus Vance', role: 'Staff Architect', dept: 'Engineering', views: '612 views', saves: '189 saves' },
                  { name: 'Sophie Zhang', role: 'Partnerships Director', dept: 'Growth', views: '890 views', saves: '245 saves' },
                  { name: 'David Chen', role: 'Senior Security Lead', dept: 'Engineering', views: '320 views', saves: '88 saves' },
                ].map((e, i) => (
                  <div key={i} className="py-3 flex justify-between items-center hover:bg-[#F8FAFC]">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#1E293B] text-white font-bold flex items-center justify-center text-xs">
                        {e.name.split(' ').map(p => p[0]).join('')}
                      </div>
                      <div>
                        <p className="font-bold text-[#0F172A] text-sm">{e.name}</p>
                        <p className="text-xs text-[#64748B]">{e.role} · {e.dept}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-xs">
                      <span className="font-mono text-[#64748B]">{e.views}</span>
                      <span className="font-mono text-[#2563EB] font-bold">{e.saves}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] font-bold text-xs">Active</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 14. /enterprise - Edge-to-Edge Governance Console */}
        {(!selected || selected === 'enterprise') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">enterprise-admin-console.webp (880×560)</h2>
            <div
              id="visual-enterprise"
              className="w-[880px] h-[560px] bg-white p-8 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-4">
                <div>
                  <h3 className="text-2xl font-bold text-[#0F172A]">Enterprise Governance & Security Console</h3>
                  <p className="text-xs text-[#64748B]">ACME Global Corporation · 250 Active Seats</p>
                </div>
                <span className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-bold">Security Settings</span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                  <p className="text-xs font-bold text-[#64748B] uppercase">SAML / SSO Status</p>
                  <p className="text-sm font-bold text-[#059669] flex items-center gap-1.5"><CheckCircle2 size={16} /> Okta & Azure AD Connected</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                  <p className="text-xs font-bold text-[#64748B] uppercase">Custom Subdomain</p>
                  <p className="text-sm font-mono font-bold text-[#2563EB]">cards.acmeglobal.com</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                  <p className="text-xs font-bold text-[#64748B] uppercase">Role Enforcement</p>
                  <p className="text-sm font-bold text-[#0F172A]">Locked Corporate Palette</p>
                </div>
              </div>

              <div className="border border-[#E2E8F0] rounded-2xl overflow-hidden text-xs">
                <div className="bg-[#F8FAFC] px-5 py-2.5 font-bold text-[#64748B] border-b border-[#E2E8F0] flex justify-between">
                  <span>Audit Log & Provisioning Activity</span>
                  <span>Last 24 Hours</span>
                </div>
                <div className="divide-y divide-[#F1F5F9] px-5">
                  <div className="py-2.5 flex justify-between text-[#334155] font-medium text-xs">
                    <span>SCIM automated seat provisioned for 12 new sales reps</span>
                    <span className="text-[#64748B] font-mono">10:14 AM</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-[#334155] font-medium text-xs">
                    <span>Mandatory vCard privacy disclaimer policy applied to all departments</span>
                    <span className="text-[#64748B] font-mono">08:30 AM</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-[#334155] font-medium text-xs">
                    <span>Automated session revocation executed on departing employee</span>
                    <span className="text-[#64748B] font-mono">Yesterday</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 15. /sales-teams - Edge-to-Edge Pipeline View */}
        {(!selected || selected === 'sales-teams') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">sales-pipeline-leads.webp (880×560)</h2>
            <div
              id="visual-sales-teams"
              className="w-[880px] h-[560px] bg-white p-8 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-4">
                <div>
                  <h3 className="text-2xl font-bold text-[#0F172A]">Sales Field Leads & Attribution</h3>
                  <p className="text-xs text-[#64748B]">Q4 Enterprise Tech Summit · 142 Leads Captured</p>
                </div>
                <span className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold shadow-sm">Sync to Salesforce / HubSpot</span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-xs font-bold text-[#64748B] uppercase">Captured Prospects</span>
                  <p className="text-3xl font-black text-[#0F172A]">142</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-xs font-bold text-[#64748B] uppercase">Top Rep This Event</span>
                  <p className="text-2xl font-bold text-[#2563EB]">Jordan Lee (48 leads)</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-xs font-bold text-[#64748B] uppercase">Follow-Up Rate</span>
                  <p className="text-2xl font-bold text-[#059669]">96% in 24 hrs</p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { lead: 'Elena Rostova · VP Product @ Horizon', rep: 'Rep: Jordan Lee', source: 'Booth NFC Tap', time: '12 min ago' },
                  { lead: 'Marcus Vance · Chief Architect @ Vector', rep: 'Rep: Maya Patel', source: 'Keynote QR Badge', time: '45 min ago' },
                  { lead: 'David Chen · VP Eng @ Nova Robotics', rep: 'Rep: Jordan Lee', source: 'Executive Dinner NFC', time: '2 hours ago' },
                ].map((item, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between items-center">
                    <div>
                      <p className="font-bold text-sm text-[#0F172A]">{item.lead}</p>
                      <p className="text-xs text-[#64748B]">{item.source} · {item.time}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs">{item.rep}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 16. /recruiters-and-networking - Edge-to-Edge Candidate View */}
        {(!selected || selected === 'recruiters-and-networking') && (
          <div className="visual-panel-wrapper flex flex-col items-center">
            <h2 className="text-sm font-mono text-gray-400 mb-2">recruiter-candidate-view.webp (880×560)</h2>
            <div
              id="visual-recruiters-and-networking"
              className="w-[880px] h-[560px] bg-white p-8 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-[#F1F5F9] pb-4">
                <div>
                  <h3 className="text-2xl font-bold text-[#0F172A]">Candidate Networking & Talent Pipeline</h3>
                  <p className="text-xs text-[#64748B]">Grace Hopper & MIT Career Fair 2026</p>
                </div>
                <span className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-bold">Sync to Greenhouse / Lever</span>
              </div>

              <div className="grid grid-cols-2 gap-5 flex-1 items-center">
                {[
                  {
                    name: 'Liam O’Connor',
                    title: 'Staff Frontend Engineer · React & WebGL',
                    notes: 'High interest in frontend core infrastructure. Portfolio reviewed at booth.',
                    req: 'Req #104: Senior UI Architect',
                  },
                  {
                    name: 'Sofia Chen',
                    title: 'Lead Product Designer · Systems & Motion',
                    notes: 'Strong presentation skills. Shared personal Figma portfolio via reciprocal card.',
                    req: 'Req #112: Staff Design Lead',
                  },
                ].map((c, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5 h-full flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-lg font-bold text-[#0F172A]">{c.name}</p>
                          <p className="text-xs text-[#2563EB] font-bold">{c.title}</p>
                        </div>
                        <span className="text-xs font-mono font-bold bg-[#EFF6FF] text-[#2563EB] px-2.5 py-1 rounded">{c.req}</span>
                      </div>
                      <div className="p-2.5 bg-white rounded-xl border border-[#E2E8F0] text-xs text-[#334155] mt-2">
                        <span className="text-[10px] font-bold text-[#64748B] uppercase block mb-0.5">Recruiter Notes:</span>
                        {c.notes}
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-1 text-xs">
                      <span className="text-[#059669] font-bold text-xs flex items-center gap-1"><CheckCircle2 size={14} /> Saved to Talent Pool</span>
                      <button className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold">Schedule Screen</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
