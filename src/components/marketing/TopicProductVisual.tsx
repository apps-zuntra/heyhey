import React, { useEffect, useState } from 'react';

export interface TopicVisualSpec {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  treatment: 'phone' | 'browser' | 'device' | 'dashboard' | 'scene';
}

interface TopicProductVisualProps {
  visual: TopicVisualSpec;
  priority?: boolean;
}

export const TopicProductVisual: React.FC<TopicProductVisualProps> = ({ visual, priority = true }) => {
  // Wide mockups (dashboards, scenes) can be opened full-size so small details are never out of reach.
  const zoomable = visual.treatment !== 'phone';
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setZoomed(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed]);
  return (
    <>
    <figure
      className={`topic-product-visual treatment-${visual.treatment}`}
      aria-label={visual.alt}
    >
      <div className="topic-visual-frame">
        {visual.treatment === 'browser' && (
          <div className="topic-visual-browser-bar" aria-hidden="true">
            <div className="topic-browser-dots">
              <span className="dot dot-red" />
              <span className="dot dot-yellow" />
              <span className="dot dot-green" />
            </div>
            <span className="topic-browser-url">heyheyy.me</span>
          </div>
        )}

        <div className="topic-visual-image-wrapper">
          {zoomable ? (
            <button type="button" className="topic-visual-zoom" onClick={() => setZoomed(true)} aria-label={`Enlarge: ${visual.alt}`}>
              <img src={visual.src} alt={visual.alt} width={visual.width} height={visual.height} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" className="topic-visual-image" />
              <span className="topic-visual-zoom-hint" aria-hidden="true">Click to enlarge</span>
            </button>
          ) : (
            <img src={visual.src} alt={visual.alt} width={visual.width} height={visual.height} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" className="topic-visual-image" />
          )}
        </div>
      </div>

      {visual.caption && (
        <figcaption className="topic-visual-caption">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-blue shrink-0 animate-pulse" aria-hidden="true" />
          <span>{visual.caption}</span>
        </figcaption>
      )}
    </figure>
      {zoomed && (
        <div className="topic-visual-lightbox" role="dialog" aria-modal="true" aria-label={visual.alt} onClick={() => setZoomed(false)}>
          <img src={visual.src} alt={visual.alt} />
          <button type="button" className="topic-visual-lightbox-close" aria-label="Close enlarged image">Close</button>
        </div>
      )}
    </>
  );
};
