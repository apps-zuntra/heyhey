import { CSSProperties, ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { QrCode } from 'lucide-react';
import './pulldown-qr.css';

interface Props {
  qrDataUrl: string;
  name: string;
  onOpenQr: () => void;
  isPreview?: boolean;
  /** Colours of the strip the QR sits on, so it suits the layout. */
  qrBackground?: string;
  qrInk?: string;
  sheetBackground?: string;
  showFloatingTrigger?: boolean;
  children: ReactNode;
}

/** Wraps any card layout: the QR waits above the card, pull the card down (scroll up) to reveal it.
 *  The wrapper owns a fixed-height scroller, so nothing here depends on how tall its parent grows. */
export function PullDownQr({
  qrDataUrl,
  name,
  onOpenQr,
  isPreview = false,
  qrBackground = '#ffffff',
  qrInk = '#101614',
  sheetBackground = '#ffffff',
  showFloatingTrigger = true,
  children,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState(0);
  useLayoutEffect(() => {
    const scroller = scrollRef.current, flow = flowRef.current, qr = qrRef.current;
    if (!scroller || !flow || !qr) return;
    // Until the reader first touches the card, always rest on it (the QR image loads late and changes the strip's height).
    const touched = { value: false };
    const markTouched = () => { touched.value = true; };
    const fit = () => {
      const height = qr.offsetHeight;
      flow.style.minHeight = `${scroller.clientHeight + height}px`;
      if (!touched.value && scroller.clientHeight > 0) scroller.scrollTop = height;
    };
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      const height = Math.max(1, qr.offsetHeight);
      setReveal(Math.max(0, Math.min(1, 1 - scroller.scrollTop / height)));
      if (settleTimer) clearTimeout(settleTimer);
      if (scroller.scrollTop > 0 && scroller.scrollTop < height) {
        settleTimer = setTimeout(() => {
          const target = scroller.scrollTop < height * 0.55 ? 0 : height;
          const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          scroller.scrollTo({ top: target, behavior: reduceMotion ? 'auto' : 'smooth' });
        }, 110);
      }
    };
    fit(); onScroll();
    const observer = new ResizeObserver(fit);
    observer.observe(scroller); observer.observe(qr);
    scroller.addEventListener('scroll', onScroll, { passive: true });
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    events.forEach(name => scroller.addEventListener(name, markTouched, { passive: true, once: true }));
    return () => {
      if (settleTimer) clearTimeout(settleTimer);
      observer.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      events.forEach(name => scroller.removeEventListener(name, markTouched));
    };
  }, []);
  const showQr = () => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  return (
    <div className={`pq-frame${isPreview ? ' pq-preview' : ''}`} style={{ '--pq-bg': qrBackground, '--pq-ink': qrInk, '--pq-sheet': sheetBackground } as CSSProperties}>
      <div ref={scrollRef} className="pq-scroll" role="region" tabIndex={0} aria-label="Business card. Pull down or press the up arrow to reveal the QR code.">
        {showFloatingTrigger && <div className={`pq-float-wrap${reveal > 0.55 ? ' is-hidden' : ''}`}><button type="button" className="pq-float" aria-label="Show my QR code" onClick={showQr}><QrCode size={21} /></button></div>}
        <div ref={flowRef} className="pq-flow">
          <div ref={qrRef} className="pq-qr">
            <button type="button" onClick={onOpenQr} aria-label={`Enlarge QR code for ${name}`}>
              {qrDataUrl ? <img src={qrDataUrl} alt={`QR code for ${name}`} width={164} height={164} /> : <span role="status">Preparing QR code…</span>}
            </button>
            <p>Scan to connect</p>
          </div>
          <div className="pq-sheet">{children}</div>
        </div>
      </div>
    </div>
  );
}
