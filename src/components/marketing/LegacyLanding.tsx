import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  ChevronDown,
  Copy,
  Download,
  Globe2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  Palette,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { MarketingNav } from './MarketingNav';
import { MarketingFooter } from './MarketingFooter';
import { InteractiveCardShowcase } from './InteractiveCardShowcase';
import { updatePageSEO } from '../../utils/seo';

const curatedTemplates = [
  {
    id: 'portrait',
    name: 'Portrait',
    tag: 'Executive & Advisory',
    desc: 'Centered introduction, balanced contact dock, and warm ivory paper.',
    paper: '#f7f2e8',
    ink: '#22352c',
    accent: '#6c8267',
    role: 'Managing Partner · Meridian Capital',
    initials: 'EB',
    namePerson: 'Elena Brooks',
  },
  {
    id: 'linen',
    name: 'Linen',
    tag: 'Legal & Consulting',
    desc: 'Warm tactile aesthetic, refined serif typography, and fine ruled frame.',
    paper: '#f8f3e9',
    ink: '#433b32',
    accent: '#9b8b72',
    role: 'Principal Counsel · Hayes & Cole',
    initials: 'TH',
    namePerson: 'Thomas Hayes',
  },
  {
    id: 'signal',
    name: 'Signal',
    tag: 'Founders & Tech',
    desc: 'Confident high-contrast typography, graphic banner, and square action pills.',
    paper: '#f2f146',
    ink: '#161817',
    accent: '#1f2925',
    role: 'Founder & CEO · Relay Systems',
    initials: 'AR',
    namePerson: 'Aria Rossi',
  },
  {
    id: 'noir',
    name: 'Noir',
    tag: 'Luxury & Architecture',
    desc: 'Dark obsidian paper, warm metallic gold accents, and quiet elegance.',
    paper: '#191b1a',
    ink: '#f2eee4',
    accent: '#c3a66e',
    role: 'Design Principal · Studio V',
    initials: 'MV',
    namePerson: 'Marcus Vance',
  },
  {
    id: 'folio',
    name: 'Folio',
    tag: 'Designers & Creatives',
    desc: 'Asymmetric portrait placement, bold editorial titles, and numbered sections.',
    paper: '#f3f5f2',
    ink: '#17251f',
    accent: '#315447',
    role: 'Creative Director · Form & Field',
    initials: 'AM',
    namePerson: 'Alex Morgan',
  },
  {
    id: 'botanical',
    name: 'Botanical',
    tag: 'Independent & Hospitality',
    desc: 'Soft arch silhouette, organic sage tones, and airy card composition.',
    paper: '#f1f5eb',
    ink: '#294438',
    accent: '#63806d',
    role: 'Founder & Sommelier · Terroir',
    initials: 'SL',
    namePerson: 'Sophie Laurent',
  },
];

const comparisonPoints = [
  {
    feature: 'Recipient experience',
    paper: 'Manual retyping of numbers from crumpled paper',
    linktree: 'Cluttered link hub with third-party ads',
    zuntra: 'Clean browser profile with instant 1-tap vCard save',
  },
  {
    feature: 'Updating information',
    paper: 'Reprints required; past cards are permanently obsolete',
    linktree: 'Links update, but contacts don’t save to address book',
    zuntra: 'Update once; every shared card reflects edits live',
  },
  {
    feature: 'Two-way lead exchange',
    paper: 'Requires recipient to carry physical paper cards',
    linktree: 'Requires third-party forms and extra tools',
    zuntra: 'Built-in reciprocal form lands in your directory',
  },
  {
    feature: 'Hardware sharing',
    paper: 'Physical stack that runs out at conferences',
    linktree: 'Manual URL typing or static QR sticker',
    zuntra: 'High-contrast dynamic QR + NFC hardware tap',
  },
  {
    feature: 'Professional impression',
    paper: 'Lost, bent, or discarded within days',
    linktree: 'Casual link aggregator look',
    zuntra: 'Bespoke native layout with your verified workspace branding',
  },
];

const pricingTiers = [
  {
    name: 'Free',
    price: '$0',
    cadence: 'Forever',
    badge: 'No credit card required',
    desc: 'Everything an individual professional needs to share and capture contacts.',
    features: [
      '2 active digital business cards',
      'High-contrast dynamic QR codes',
      'Instant 1-tap vCard contact downloads',
      'Two-way contact exchange form',
      'Core native layout templates',
      'Full mobile browser responsive rendering',
    ],
    cta: 'Create Your Card',
    ctaHref: '/signup',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$4.99',
    cadence: 'per month, billed annually',
    badge: 'For Active Professionals',
    desc: 'For active consultants, founders, and professionals who network regularly.',
    features: [
      'Unlimited digital business cards',
      'Custom vanity URL (heyheyy.com/you)',
      'NFC smart card tap writing scripts',
      'Branded email signature generator',
      'Zoom & Teams virtual backgrounds',
      'CSV / vCard directory contact exports',
      'Priority support',
    ],
    cta: 'Start Pro Free Trial',
    ctaHref: '/signup',
    featured: true,
  },
  {
    name: 'Teams',
    price: '$3.99',
    cadence: 'per user / month, billed annually',
    badge: 'For Organizations',
    desc: 'Centralized brand controls, departments, and unified contact directories.',
    features: [
      'Everything in Pro for all members',
      'Centralized workspace admin console',
      'Department grouping & role controls',
      'Enforced company logo & brand color themes',
      'Shared contacts directory & lead tracking',
      'Bulk member onboarding',
    ],
    cta: 'Explore Teams',
    ctaHref: '/contact-us',
    featured: false,
  },
];

const solutions = [
  {
    name: 'For people',
    title: 'One link for every version of you.',
    copy: 'Share a clean professional identity, your work, and the exact ways you want people to reach you.',
    note: 'Personal cards · portfolios · direct contact',
    tone: 'yellow',
  },
  {
    name: 'For teams',
    title: 'Everyone on-brand. Nobody boxed in.',
    copy: 'Organize cards by department, keep company details consistent, and let every person still feel like themselves.',
    note: 'Team cards · brand controls · shared insights',
    tone: 'blue',
  },
  {
    name: 'For events',
    title: 'Registration, arrival, connection.',
    copy: 'Give guests a focused registration page, a private admission pass, and a simpler way to stay connected after the room clears.',
    note: 'Event pages · QR passes · staff check-in',
    tone: 'mint',
  },
];

const faqs = [
  [
    'Does the person I meet need HeyHeyy?',
    'No. Your card opens in their browser. They can view it, save your contact, or share their details without downloading an app or creating an account.',
  ],
  [
    'Can I control what is public?',
    'Yes. You choose which supported contact channels and details appear on your public card, and can review the preview before sharing.',
  ],
  [
    'Can I use HeyHeyy with an NFC card?',
    'Yes. Write your public HeyHeyy link to a standard NFC tag or card, or share the same link through your QR code, email signature, and website.',
  ],
  [
    'What can a company manage?',
    'A workspace brings employee cards, departments, brand settings, captured contacts, events, and engagement views together in one place.',
  ],
  [
    'What is the free plan boundary?',
    'The Free plan includes 2 full digital cards with dynamic QR codes, 1-tap vCard downloads, and 2-way contact exchange. There is no trial expiration on free cards.',
  ],
  [
    'What is the difference between a card QR and an event pass?',
    'A card QR opens a public profile. An event admission QR is a private credential for check-in and should not be shared publicly.',
  ],
];

export const LegacyLanding: React.FC = () => {
  const { user } = useAuth();
  const [solution, setSolution] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const primaryHref = user ? '/admin' : '/signup';
  const primaryCtaLabel = user ? 'Open your workspace' : 'Create Your Card';

  useEffect(() => {
    updatePageSEO({
      title: 'HeyHeyy — Digital Business Cards for Real-World Connections',
      description: 'A polished, living professional identity people can open, save, and act on instantly. No app for them. No stale details for you.',
      canonicalPath: '/',
    });
  }, []);

  return (
    <div className="marketing z-landing">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <MarketingNav />

      <main id="content">
        {/* HERO SECTION */}
        <section className="z-hero">
          <div className="z-hero-copy">
            <p className="z-kicker">
              <Sparkles size={15} /> Digital cards for real-world connections
            </p>
            <h1>
              You made an impression.<br />
              Make it <span>stay.</span>
            </h1>
            <p className="z-lede">
              A polished, living professional identity people can open, save, and act on instantly. No app for them. No stale details for you.
            </p>
            <div className="z-hero-actions">
              <a className="z-pill z-pill-signal" href={primaryHref}>
                {primaryCtaLabel} <ArrowRight size={17} />
              </a>
              <a className="z-text-link" href="/studio">
                Explore card designs <ArrowUpRight size={15} />
              </a>
            </div>
            <p className="z-fineprint">
              <Check size={14} /> Free forever for 2 cards • Share by QR, link, NFC, or email signature
            </p>
          </div>

          <div className="z-handoff" aria-label="Illustration of a HeyHeyy card being saved to a phone">
            <div className="z-handoff-head">
              <span>THE HANDOFF</span>
              <span>SCAN → OPEN → SAVE</span>
            </div>
            <div className="z-stage">
              <div className="z-qr-card">
                <div className="z-mini-brand">FF</div>
                <div>
                  <strong>Alex Morgan</strong>
                  <span>Design director · Form & Field</span>
                </div>
                <div className="z-fake-qr">
                  <QrCode size={74} />
                </div>
                <small>Point your camera here</small>
              </div>
              <div className="z-transfer">
                <span>1 tap</span>
                <ArrowRight size={28} />
              </div>
              <div className="z-phone">
                <div className="z-phone-bar" />
                <div className="z-avatar">AM</div>
                <span className="z-phone-label">CONTACT PREVIEW</span>
                <h2>Alex Morgan</h2>
                <p>
                  Design director<br />Form & Field
                </p>
                <div className="z-save">
                  <Download size={15} /> Save to contacts
                </div>
                <div className="z-contact-lines">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
            <div className="z-handoff-foot">
              <BadgeCheck size={17} />
              <span>The recipient stays in their browser. Their address book does the rest.</span>
            </div>
          </div>
        </section>

        {/* PROOF STRIP */}
        <section className="z-proof-strip" aria-label="Verified product facts">
          <span>
            <strong>No recipient app</strong> Browser-first sharing in Safari, Chrome, and Android
          </span>
          <span>
            <strong>Always current</strong> Edit details once; every shared card updates live
          </span>
          <span>
            <strong>Two-way exchange</strong> Capture incoming leads directly into your workspace
          </span>
        </section>

        {/* 01 / HOW IT WORKS */}
        <section id="how" className="z-section z-how">
          <div className="z-section-intro">
            <p className="z-index">01 / THE SIMPLE PART</p>
            <h2>
              From introduction<br />to saved contact.
            </h2>
            <p>Three small steps. No awkward explanation while someone waits.</p>
          </div>
          <div className="z-steps">
            <article>
              <span>1</span>
              <QrCode />
              <h3>Show your card</h3>
              <p>Open your high-contrast QR code, tap an NFC card, or send your personal link.</p>
            </article>
            <article>
              <span>2</span>
              <Globe2 />
              <h3>They open it</h3>
              <p>Your profile loads in the browser they already use. Nothing for them to install.</p>
            </article>
            <article>
              <span>3</span>
              <Download />
              <h3>They save you</h3>
              <p>One tap downloads your verified vCard straight into their phone’s contact book.</p>
            </article>
          </div>
        </section>

        {/* INTERACTIVE SHOWCASE STAGE */}
        <section className="py-12 px-6 bg-surface-soft border-y border-hairline">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-8">
              <p className="text-xs font-mono uppercase tracking-widest text-brand-blue font-bold">Try It Yourself</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-2">Test the card recipient experience.</h2>
              <p className="text-xs sm:text-sm text-slate mt-1">See how the digital card, QR scanner, NFC tap, and two-way exchange perform in real time.</p>
            </div>
            <InteractiveCardShowcase compact />
          </div>
        </section>

        {/* 02 / NATIVE TEMPLATES GALLERY */}
        <section id="templates" className="z-section">
          <div className="z-section-intro">
            <p className="z-index">02 / CRAFTED TEMPLATES</p>
            <h2>
              Twenty layouts.<br />Zero design software.
            </h2>
            <p>
              Choose from layouts made for executives, consultants, founders, and creatives. Your brand colors and typography adapt automatically.
            </p>
          </div>

          <div className="z-template-grid">
            {curatedTemplates.map((t) => (
              <div key={t.id} className="z-template-card">
                <div
                  className="z-template-preview"
                  style={{
                    backgroundColor: t.paper,
                    color: t.ink,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: t.accent,
                        color: t.paper,
                      }}
                    >
                      {t.id}
                    </span>
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                      style={{
                        backgroundColor: t.ink,
                        color: t.paper,
                      }}
                    >
                      {t.initials}
                    </div>
                  </div>
                  <div>
                    <div className="z-mini-name">{t.namePerson}</div>
                    <div className="z-mini-role">{t.role}</div>
                  </div>
                  <div
                    className="py-1 px-3 rounded-full text-[9px] font-bold text-center"
                    style={{
                      backgroundColor: t.accent,
                      color: '#ffffff',
                    }}
                  >
                    Save Contact
                  </div>
                </div>

                <div className="z-template-info">
                  <span className="z-template-tag">{t.tag}</span>
                  <h4>{t.name}</h4>
                  <p>{t.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <a href="/studio" className="z-pill z-pill-dark inline-flex items-center gap-2">
              <Palette size={16} /> Explore All 20+ Layouts in Studio <ArrowRight size={16} />
            </a>
          </div>
        </section>

        {/* 03 / REAL COMPARISON SECTION */}
        <section id="comparison" className="z-section bg-surface-soft border-y border-hairline">
          <div className="z-section-intro">
            <p className="z-index">03 / THE DIFFERENCE</p>
            <h2>
              Why modern teams<br />retire paper cards.
            </h2>
            <p>
              Paper business cards get lost. Static link trees feel like social aggregators. HeyHeyy is built for real client meetings.
            </p>
          </div>

          <div className="z-comparison-wrap">
            <table className="z-comparison-table" aria-label="Comparison between paper cards, link in bio, and HeyHeyy">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Paper Business Card</th>
                  <th>Static Link-In-Bio</th>
                  <th>HeyHeyy Living Card</th>
                </tr>
              </thead>
              <tbody>
                {comparisonPoints.map((point) => (
                  <tr key={point.feature}>
                    <td>
                      <strong>{point.feature}</strong>
                    </td>
                    <td>
                      <span className="flex items-start gap-1.5 text-slate">
                        <X size={15} className="text-red-500 shrink-0 mt-0.5" />
                        {point.paper}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-start gap-1.5 text-slate">
                        <X size={15} className="text-amber-600 shrink-0 mt-0.5" />
                        {point.linktree}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-start gap-1.5 font-semibold text-ink">
                        <Check size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                        {point.zuntra}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 04 / SOLUTIONS */}
        <section id="solutions" className="z-section z-solutions">
          <div className="z-section-intro">
            <p className="z-index">04 / BUILT AROUND YOU</p>
            <h2>
              One platform.<br />Different introductions.
            </h2>
          </div>
          <div className="z-solution-layout">
            <div className="z-solution-tabs" role="tablist" aria-label="HeyHeyy solutions">
              {solutions.map((item, index) => (
                <button
                  key={item.name}
                  role="tab"
                  aria-selected={solution === index}
                  onClick={() => setSolution(index)}
                >
                  <span>0{index + 1}</span>
                  {item.name}
                  <ArrowRight size={17} />
                </button>
              ))}
            </div>
            <article className={`z-solution-card ${solutions[solution].tone}`}>
              <p>{solutions[solution].name}</p>
              <h3>{solutions[solution].title}</h3>
              <p>{solutions[solution].copy}</p>
              <div>{solutions[solution].note}</div>
              <a href="/studio">
                See it in the design studio <ArrowUpRight size={16} />
              </a>
            </article>
          </div>
        </section>

        {/* 05 / THE WHOLE CONNECTION */}
        <section id="features" className="z-section z-features">
          <div className="z-section-intro">
            <p className="z-index">05 / THE PLATFORM</p>
            <h2>More than a prettier QR code.</h2>
            <p>HeyHeyy carries the relationship beyond the first scan.</p>
          </div>
          <div className="z-feature-grid">
            <article className="z-feature-lead">
              <div className="z-orbit">
                <div>AM</div>
                <span>
                  <QrCode />
                </span>
                <i>
                  <Check />
                </i>
              </div>
              <h3>A living professional identity</h3>
              <p>
                Change your title, links, or story once. Every place you have shared your card points to the latest version.
              </p>
            </article>
            <article>
              <Copy />
              <h3>Share it everywhere</h3>
              <p>Use a clean link, downloadable QR, email signature, or NFC tag.</p>
            </article>
            <article>
              <Users />
              <h3>Exchange details</h3>
              <p>Turn a one-way profile into a new contact saved in your workspace directory.</p>
            </article>
            <article>
              <ShieldCheck />
              <h3>Choose what is public</h3>
              <p>Control supported contact channels before your card goes live.</p>
            </article>
            <article>
              <Sparkles />
              <h3>Fit the moment</h3>
              <p>Use layouts made for executives, consultants, creatives, and events.</p>
            </article>
          </div>
        </section>

        {/* 06 / EDITORIAL MANIFESTO */}
        <section className="z-editorial">
          <blockquote>“The best business card is the one that becomes a saved contact.”</blockquote>
          <div>
            <p>HEYHEYY PRINCIPLE №1</p>
            <span>Design every step for the person receiving it. Zero apps. Zero friction.</span>
          </div>
        </section>

        {/* 07 / TRANSPARENT PRICING */}
        <section id="pricing" className="z-section">
          <div className="z-section-intro">
            <p className="z-index">07 / HONEST PRICING</p>
            <h2>
              Start free.<br />Upgrade when you grow.
            </h2>
            <p>
              No credit card required to start. Individual professionals can use the 2-card free plan indefinitely.
            </p>
          </div>

          <div className="z-pricing-grid">
            {pricingTiers.map((tier) => (
              <div key={tier.name} className={`z-pricing-card ${tier.featured ? 'is-featured' : ''}`}>
                <span className="z-pricing-badge">{tier.badge}</span>
                <h3 className="text-xl font-bold">{tier.name}</h3>
                <div className="z-pricing-price">
                  {tier.price}
                  <span className="z-pricing-cadence">/ {tier.cadence}</span>
                </div>
                <p className="z-pricing-desc">{tier.desc}</p>

                <ul className="z-pricing-features">
                  {tier.features.map((feat) => (
                    <li key={feat}>
                      <Check size={15} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <a
                  href={user ? '/admin' : tier.ctaHref}
                  className={`z-pill ${tier.featured ? 'z-pill-signal' : 'z-pill-dark'} w-full text-center`}
                >
                  {user ? 'Go to Workspace' : tier.cta} <ArrowRight size={15} />
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* 08 / FAQS */}
        <section id="questions" className="z-section z-faq">
          <div className="z-section-intro">
            <p className="z-index">08 / GOOD TO KNOW</p>
            <h2>
              Questions before<br />you share.
            </h2>
          </div>
          <div className="z-faq-list">
            {faqs.map((item, index) => (
              <div className="z-faq-item" key={item[0]}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  aria-expanded={openFaq === index}
                >
                  <span>{item[0]}</span>
                  <ChevronDown className={openFaq === index ? 'is-open' : ''} />
                </button>
                {openFaq === index && <p>{item[1]}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="z-final">
          <p className="z-index">YOUR NEXT INTRODUCTION</p>
          <h2>
            Give people a better<br />way to remember you.
          </h2>
          <div>
            <a className="z-pill z-pill-signal" href={primaryHref}>
              {primaryCtaLabel} <ArrowRight size={17} />
            </a>
            <span>No app required for recipients • Free plan includes 2 cards</span>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
};
