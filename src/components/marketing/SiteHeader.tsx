import React, { useState } from 'react';
import NavigationMenu4 from '../ui/navigation-menu4';
import { PillButton } from '../../design-system';
import { getAppUrl } from '../../utils/app-url';

export const SiteHeader: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <header>
      <a href="/" className="brand" aria-label="HeyHeyy home">
        <img src="/assets/0ae4f.svg" alt="HeyHeyy" />
      </a>
      <nav className={open ? 'open' : ''}>
        <NavigationMenu4 onNavigate={() => setOpen(false)} />
      </nav>
      <div className="header-actions">
        <a href={getAppUrl('/login')}>Log In</a>
        <PillButton href={getAppUrl('/signup')}>Create Your Card</PillButton>
      </div>
      <button
        type="button"
        className="menu"
        onClick={() => setOpen((value) => !value)}
        aria-label="Toggle navigation"
        aria-expanded={open}
      >
        <span />
        <span />
      </button>
    </header>
  );
};

export default SiteHeader;
