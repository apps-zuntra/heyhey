import React from 'react';
import { TopicPageLayout } from '../TopicPageLayout';
import { CalendarCheck, RefreshCw, Tag, Users } from 'lucide-react';
import { getAppUrl } from '@/utils/app-url';

export const ShowcaseCardPage: React.FC = () => (
  <TopicPageLayout
    slug="showcase-card"
    category="Products"
    badge="Showcase Card"
    badgeColor="#5f7500"
    badgeLayerColor="#dcf214"
    title="Showcase Card for Listings and Products"
    headline="Turn a listing, a product or a venue into a card people can open on the spot."
    subheadline="Put the price, the highlights, a brochure and a booking button on one page. Share it by QR code, NFC tap or link, and update it any time without reprinting."
    visual={{
      src: '/marketing/visuals/showcase-card.webp',
      alt: 'Sample property showcase card with price, highlights and a book a tour button',
      width: 480,
      height: 740,
      caption: 'A sample property listing. Open the live version to explore it.',
      treatment: 'phone',
    }}
    actions={{
      primaryLabel: 'Open the live demo',
      primaryHref: getAppUrl('/card/demo-showcase'),
      secondaryLabel: 'All Products',
      secondaryHref: '/product',
    }}
    keyFeatures={[
      { title: 'Price and highlights up front', description: 'Show the headline price and the features that matter in a glance.', icon: Tag },
      { title: 'Brochure and booking built in', description: 'Link a brochure, a calendar or an enquiry form behind one clear button.', icon: CalendarCheck },
      { title: 'Update without reprinting', description: 'Change the price or availability and every shared link shows the latest.', icon: RefreshCw },
      { title: 'Capture the enquiry', description: 'Interested visitors can leave their details straight into your lead list.', icon: Users },
    ]}
  />
);

export default ShowcaseCardPage;
