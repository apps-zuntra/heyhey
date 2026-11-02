import React from 'react';
import { getAppUrl } from '../../utils/app-url';

const footerNav = [
  {
    title: 'Product',
    links: [
      ['Product Overview', '/product'],
      ['Digital Business Cards', '/digital-business-cards'],
      ['QR Code Cards', '/qr-business-cards'],
      ['NFC Smart Cards', '/nfc-business-cards'],
      ['Email Signatures', '/email-signatures'],
      ['Virtual Backgrounds', '/virtual-backgrounds'],
      ['Digital Wallet Cards', '/digital-wallet'],
      ['Contact Management', '/contact-management'],
      ['Lead Capture CRM', '/lead-capture'],
      ['Scan & View Analytics', '/analytics'],
    ],
  },
  {
    title: 'Solutions',
    links: [
      ['Solutions Overview', '/solutions'],
      ['For Individuals', '/individuals'],
      ['For Freelancers', '/freelancers'],
      ['For Small Business', '/small-business'],
      ['For Teams', '/teams'],
      ['For Enterprise', '/enterprise'],
      ['For Sales Teams', '/sales-teams'],
      ['Recruiters & Networking', '/recruiters-and-networking'],
    ],
  },
  {
    title: 'Platform',
    links: [
      ['How It Works', '/how-it-works'],
      ['Pricing Plans', '/pricing'],
      ['HeyHeyy Studio', getAppUrl('/studio')],
      ['Workspace Admin', getAppUrl('/admin')],
      ['Sign In to Dashboard', getAppUrl('/login')],
      ['Create Free Account', getAppUrl('/signup')],
    ],
  },
  {
    title: 'Resources',
    links: [
      ['Resources Hub', '/resources'],
      ['Blog & Stories', '/blog'],
      ['Guides & Tutorials', '/guides'],
      ['Help Center', '/help'],
      ['Frequently Asked Questions', '/faq'],
      ['Contact Support', '/contact'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['Company Overview', '/company'],
      ['About HeyHeyy', '/about'],
      ['Book a Demo', '/contact-us'],
      ['Careers', '/careers'],
      ['Privacy Policy', '/privacy'],
      ['Terms of Service', '/terms'],
      ['Security Architecture', '/security'],
    ],
  },
] as const;

export const SiteFooter: React.FC = () => (
  <footer className="footer">
    <div className="footer-grid">
      {footerNav.map((column) => (
        <div key={column.title}>
          <h3>{column.title}</h3>
          {column.links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
        </div>
      ))}
    </div>
    <div className="footer-bottom">
      <img src="/assets/1c1bb.svg" alt="HeyHeyy" />
      <div>
        © {new Date().getFullYear()} HeyHeyy. All rights reserved. <span>•</span>{' '}
        <a href="/privacy">Privacy</a>{' '}
        <span>•</span>{' '}
        <a href="/terms">Terms</a>{' '}
        <span>•</span>{' '}
        <a href="/security">Security</a>
      </div>
    </div>
  </footer>
);

export default SiteFooter;
