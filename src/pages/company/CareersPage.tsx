import React, { useEffect } from 'react';
import { MarketingBreadcrumb } from '@/components/marketing/MarketingBreadcrumb';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { PillButton, StackedBadge } from '@/design-system';
import { routeMeta, updatePageSEO } from '@/utils/seo';

const APPLY_URL = 'https://www.talvivo.io/careers/heyheyy';

export const CareersPage: React.FC = () => {
  useEffect(() => {
    const meta = routeMeta('/careers');
    updatePageSEO({ title: meta.title, description: meta.description, canonicalPath: '/careers' });
  }, []);

  return (
    <div className="site">
      <SiteHeader />
      <MarketingBreadcrumb current="Careers" parent={{ label: 'Company' }} />
      <main>
        <section
          style={{
            display: 'flex',
            alignItems: 'center',
            minHeight: '520px',
            padding: '64px max(5.55vw, 40px) 72px',
            background: '#fbfbfb',
            borderBottom: '0.8px solid #d3d9e5',
          }}
        >
          <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
            <StackedBadge color="#395afa" layerColor="#eaf6ff" className="mb-4">
              JOIN OUR TEAM
            </StackedBadge>
            <h1
              style={{
                margin: '20px 0',
                fontSize: 'clamp(38px, 4.8vw, 64px)',
                lineHeight: 1.06,
                fontWeight: 600,
                letterSpacing: '-2px',
                color: '#12141b',
                fontFamily: 'var(--z-font-body, sans-serif)',
              }}
            >
              Careers at HeyHeyy
            </h1>
            <p
              style={{
                maxWidth: '540px',
                margin: '0 0 32px',
                fontSize: '18px',
                lineHeight: 1.6,
                color: '#515148',
                fontFamily: 'var(--z-font-support, sans-serif)',
                fontWeight: 500,
              }}
            >
              We're building the future of digital business cards. See our open roles and apply in a couple of minutes.
            </p>
            {/* Plain anchor on purpose: external link, opens in a new tab, no router involvement. */}
            <PillButton href={APPLY_URL} target="_blank" rel="noopener noreferrer">
              Click here to apply →
            </PillButton>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
};

export default CareersPage;
