import React from 'react';
import { TopicPageLayout } from '../TopicPageLayout';
import { Download, Link, RefreshCw, Sparkles } from 'lucide-react';
import { getAppUrl } from '@/utils/app-url';

export const CreatorCardPage: React.FC = () => (
  <TopicPageLayout
    slug="creator-card"
    category="Products"
    badge="Creator Card"
    badgeColor="#fd4ec2"
    badgeLayerColor="#ffbee8"
    title="Creator Card for Portfolios"
    headline="Put your best work, your links and your contact details in one tap."
    subheadline="A portfolio card for designers, artists and developers: a featured project, your channels and a save contact button, shared with a QR code or link."
    visual={{
      src: '/marketing/visuals/creator-card.webp',
      alt: 'Sample creator portfolio card with a featured project and social links',
      width: 480,
      height: 740,
      caption: 'A sample creator card. Open the live version to see it in action.',
      treatment: 'phone',
    }}
    actions={{
      primaryLabel: 'Open the live demo',
      primaryHref: getAppUrl('/card/demo-creator'),
      secondaryLabel: 'All Products',
      secondaryHref: '/product',
    }}
    keyFeatures={[
      { title: 'Featured project', description: 'Lead with the one piece of work you most want people to see.', icon: Sparkles },
      { title: 'All your links', description: 'Portfolio, GitHub, YouTube and more, each with its own button.', icon: Link },
      { title: 'Save contact in one tap', description: 'Clients and collaborators keep your details without typing them in.', icon: Download },
      { title: 'Always current', description: 'Swap the featured project whenever you ship something new.', icon: RefreshCw },
    ]}
  />
);

export default CreatorCardPage;
