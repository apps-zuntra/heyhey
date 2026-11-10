import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

interface Props {
  /** Called once per distinct code; the same code is ignored for a few seconds so one pass is not submitted twice. */
  onCode: (text: string) => void;
  paused?: boolean;
}

/** Live QR scanner. Uses the browser's BarcodeDetector where it exists, otherwise decodes frames with jsQR (iPhone Safari). */
export const QrCameraScanner: React.FC<Props> = ({ onCode, paused }) => {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef({ text: '', at: 0 });
  const handler = useRef(onCode);
  const isPaused = useRef(Boolean(paused));
  const [error, setError] = useState('');
  handler.current = onCode;
  isPaused.current = Boolean(paused);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;
    const Detector = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
    const detector = Detector ? new Detector({ formats: ['qr_code'] }) : null;

    const emit = (text: string) => {
      const now = Date.now();
      if (!text || (text === last.current.text && now - last.current.at < 4000) || isPaused.current) return;
      last.current = { text, at: now };
      handler.current(text);
    };

    const tick = async () => {
      if (stopped) return;
      const el = video.current;
      if (el && el.readyState >= 2 && el.videoWidth) {
        try {
          if (detector) {
            const found = await detector.detect(el);
            if (found[0]?.rawValue) emit(found[0].rawValue);
          } else if (canvas.current) {
            const scale = Math.min(1, 640 / el.videoWidth);
            const w = Math.round(el.videoWidth * scale), h = Math.round(el.videoHeight * scale);
            canvas.current.width = w; canvas.current.height = h;
            const ctx = canvas.current.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(el, 0, 0, w, h);
              const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
              if (code?.data) emit(code.data);
            }
          }
        } catch { /* a frame that cannot be read is skipped */ }
      }
      frame = window.setTimeout(tick, detector ? 150 : 220);
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setError('This browser cannot use the camera here. Type a code or email below.'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (stopped) { stream.getTracks().forEach(t => t.stop()); return; }
        if (video.current) { video.current.srcObject = stream; await video.current.play().catch(() => undefined); }
        tick();
      } catch {
        setError('Camera access was blocked. Allow it in your browser settings, or type a code or email below.');
      }
    })();

    return () => { stopped = true; window.clearTimeout(frame); stream?.getTracks().forEach(t => t.stop()); };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl bg-black">
      <video ref={video} className="absolute inset-0 w-full h-full object-cover" muted playsInline aria-label="Camera view for scanning pass QR codes" />
      <canvas ref={canvas} className="hidden" />
      {error ? <p role="alert" className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-white/80">{error}</p> : (
        <div aria-hidden className="absolute inset-8 rounded-2xl border-2 border-white/70 pointer-events-none" />
      )}
    </div>
  );
};
