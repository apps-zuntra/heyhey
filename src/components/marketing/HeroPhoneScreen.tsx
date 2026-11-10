import React, { useEffect, useState } from 'react';
import './hero-phone.css';

/**
 * Lives on the blank phone in the home hero picture and cycles through the four card types.
 * It is decorative (the picture already has alt text), uses the repo's sample photos, and stands still for people who
 * prefer reduced motion.
 */
const SLIDES = [
  { kind: 'Design', name: 'Elena Rostova', role: 'Product Designer', photo: '/marketing/assets/elena.jpg', bg: '#eaf67a' },
  { kind: 'Build', name: 'Arjun Mehta', role: 'Indie Builder', photo: '/marketing/assets/arjun-mehta.jpg', bg: '#ff8cb8' },
  { kind: 'Create', name: 'Sophie Laurent', role: 'Content Creator', photo: '/marketing/assets/sophie.jpg', bg: '#5b9bff' },
  { kind: 'Connect', name: 'Marcus Webb', role: 'Freelancer', photo: '/marketing/assets/marcus.jpg', bg: '#f3ecdf' },
] as const;

const INTERVAL_MS = 3600;

export const HeroPhoneScreen: React.FC = () => {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      setActive((index) => (index + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="hero-phone-screen" aria-hidden="true">
      {SLIDES.map((slide, index) => (
        <div key={slide.kind} className={`hero-phone-slide${index === active ? ' is-active' : ''}`}>
          <div className="hero-phone-cover" style={{ background: slide.bg }}>
            <span>{slide.kind}</span>
          </div>
          <img className="hero-phone-avatar" src={slide.photo} alt="" loading="eager" decoding="async" />
          <p className="hero-phone-name">{slide.name}</p>
          <p className="hero-phone-role">{slide.role}</p>
          <span className="hero-phone-save">Save contact</span>
          <div className="hero-phone-chips">
            <span>Call</span>
            <span>Email</span>
            <span>Web</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default HeroPhoneScreen;
