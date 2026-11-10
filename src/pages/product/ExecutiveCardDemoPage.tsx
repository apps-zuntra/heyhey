import React from 'react';
import { TopicPageLayout } from '../TopicPageLayout';
import { Download, Palette, QrCode, Smartphone } from 'lucide-react';
import { getAppUrl } from '@/utils/app-url';

export const ExecutiveCardDemoPage: React.FC = () => (
  <TopicPageLayout
    slug="executive-card-demo"
    category="Products"
    badge="Business Card"
    badgeColor="#395afa"
    badgeLayerColor="#bedffe"
    title="Live Business Card Demo"
    headline="See a real executive card the way your contacts will."
    subheadline="Open a working sample card: tap to call, email or message, then save the contact to your phone in one tap. No app and no sign-up needed."
    visual={{
      src: '/marketing/visuals/digital-business-card.webp',
      alt: 'Sample executive digital business card with contact buttons and a save contact action',
      width: 480,
      height: 740,
      caption: 'A sample executive card. Open the live version to try every button.',
      treatment: 'phone',
    }}
    actions={{
      primaryLabel: 'Open the live demo',
      primaryHref: getAppUrl('/card/demo-executive'),
      secondaryLabel: 'All Products',
      secondaryHref: '/product',
    }}
    keyFeatures={[
      { title: 'One-tap contact save', description: 'Download a ready-made vCard straight to Apple Contacts or Google Contacts.', icon: Download },
      { title: 'Every channel in one place', description: 'Phone, email, WhatsApp, LinkedIn and website, each with its own button.', icon: Smartphone },
      { title: 'Your brand, locked in', description: 'Logo, colours and layout stay consistent across a whole team.', icon: Palette },
      { title: 'Opens anywhere', description: 'Works from a QR code, an NFC tap or a plain link, in any modern browser.', icon: QrCode },
    ]}
  />
);

export default ExecutiveCardDemoPage;
