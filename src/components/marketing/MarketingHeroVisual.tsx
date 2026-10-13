import React from 'react';
import { ArrowUpRight, Check, Clock3, Mail, QrCode, ShieldCheck, Users } from 'lucide-react';

type HeroVisualKind = 'product' | 'solutions' | 'pricing' | 'about' | 'blog' | 'contact' | 'topic';

interface MarketingHeroVisualProps {
  kind: HeroVisualKind;
  title?: string;
  items?: string[];
  badge?: string;
  note?: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
}

export const MarketingHeroVisual: React.FC<MarketingHeroVisualProps> = ({ kind, title, items = [], badge, note, icon: TopicIcon = QrCode }) => {
  if (kind === 'product') {
    return (
      <div className="marketing-hero-visual hero-visual-product" aria-label="Preview of a Zuntra digital card">
        <div className="hero-product-browser">
          <div className="hero-visual-bar"><span /><span /><span /><small>zuntra.cards/alex</small></div>
          <div className="hero-product-card">
            <div className="hero-product-avatar">AM</div>
            <small>Product strategy · Vertex Labs</small>
            <strong>Alex Morgan</strong>
            <p>Building useful systems for modern teams.</p>
            <div className="hero-product-save"><Check size={14} /> Save contact</div>
            <div className="hero-product-actions"><span>Call</span><span>Email</span><span>Connect</span></div>
          </div>
        </div>
        <div className="hero-product-qr"><QrCode /><span>Share anywhere</span></div>
      </div>
    );
  }

  if (kind === 'solutions') {
    return (
      <div className="marketing-hero-visual hero-visual-solutions" aria-label="Team workspace visualization">
        <div className="hero-workspace-head"><span>Meridian workspace</span><strong>24 active cards</strong></div>
        <div className="hero-workspace-stats"><span><b>86%</b> brand adoption</span><span><b>148</b> new contacts</span></div>
        <div className="hero-team-list">
          {['Elena Brooks', 'Marcus Vance', 'Sophie Zhang'].map((name, index) => (
            <div key={name}>
              <span className={`hero-team-avatar tone-${index}`}>{name.split(' ').map(part => part[0]).join('')}</span>
              <p><strong>{name}</strong><small>{index === 0 ? 'Leadership' : index === 1 ? 'Sales' : 'Partnerships'}</small></p>
              <Check size={15} />
            </div>
          ))}
        </div>
        <div className="hero-workspace-foot"><Users size={15} /> One brand. Every introduction.</div>
      </div>
    );
  }

  if (kind === 'pricing') {
    return (
      <div className="marketing-hero-visual hero-visual-pricing" aria-label="Compact comparison of Zuntra pricing plans">
        <p>Choose your fit</p>
        <div className="hero-price-row"><span>Free</span><strong>$0</strong><small>2 cards</small></div>
        <div className="hero-price-row is-featured"><span>Pro</span><strong>$4.99</strong><small>Unlimited</small></div>
        <div className="hero-price-row"><span>Teams</span><strong>$3.99</strong><small>per member</small></div>
        <div className="hero-price-note"><Check size={14} /> No credit card to start</div>
      </div>
    );
  }

  if (kind === 'about') {
    return (
      <div className="marketing-hero-visual hero-visual-about" aria-label="Zuntra founding principle">
        <span className="hero-about-year">2024—now</span>
        <blockquote>“Design for the person receiving the card.”</blockquote>
        <div><span>01</span><p>Open in any browser</p></div>
        <div><span>02</span><p>Save in one tap</p></div>
        <div><span>03</span><p>Keep details current</p></div>
      </div>
    );
  }

  if (kind === 'blog') {
    return (
      <div className="marketing-hero-visual hero-visual-blog" aria-label="Featured article">
        <div className="hero-article-cover"><QrCode /><span>Field notes № 18</span></div>
        <small>Featured · 5 min read</small>
        <strong>Why great introductions should end in a saved contact.</strong>
        <a href="#latest-stories">Read the latest <ArrowUpRight size={15} /></a>
      </div>
    );
  }

  if (kind === 'contact') {
    return (
      <div className="marketing-hero-visual hero-visual-contact" aria-label="Ways to contact Zuntra">
        <div><Mail size={18} /><p><small>Sales and partnerships</small><strong>hello@zuntra.cards</strong></p></div>
        <div><Clock3 size={18} /><p><small>Typical response</small><strong>Within one business day</strong></p></div>
        <div><ShieldCheck size={18} /><p><small>Enterprise demos</small><strong>Security and rollout planning</strong></p></div>
        <a href="mailto:hello@zuntra.cards">Start a conversation <ArrowUpRight size={15} /></a>
      </div>
    );
  }

  return (
    <div className="marketing-hero-visual hero-visual-topic" aria-label={`${title ?? 'Zuntra'} capabilities`}>
      <div className="hero-topic-heading"><span>{badge ?? 'Built into Zuntra'}</span><TopicIcon size={24} /></div>
      <strong>{title}</strong>
      <div className="hero-topic-list">
        {items.slice(0, 3).map((item, index) => (
          <div key={item}><span>0{index + 1}</span><p>{item}</p><Check size={15} /></div>
        ))}
      </div>
      <small>{note ?? 'Focused tools for this offer'}</small>
    </div>
  );
};
