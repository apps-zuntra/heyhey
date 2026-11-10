import React, { useEffect, useRef, useState } from 'react';
import Button from './Button';

interface ImageCropperProps {
  file: File;
  /** width / height of the final image, e.g. 1 for a portrait or 16/9 for a cover. */
  aspect: number;
  /** Width in pixels of the exported image. */
  outputWidth: number;
  quality?: number;
  title?: string;
  onCancel: () => void;
  onApply: (dataUrl: string) => void;
}

const VIEW_WIDTH = 300;

/** Zoom slider plus drag-to-reposition crop, so people choose how their photo is framed. */
export const ImageCropper: React.FC<ImageCropperProps> = ({ file, aspect, outputWidth, quality = 0.88, title = 'Adjust photo', onCancel, onApply }) => {
  const viewHeight = Math.round(VIEW_WIDTH / aspect);
  const [src, setSrc] = useState('');
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [error, setError] = useState('');
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const base = natural ? Math.max(VIEW_WIDTH / natural.w, viewHeight / natural.h) : 1;
  const scale = base * zoom;
  const drawW = natural ? natural.w * scale : 0;
  const drawH = natural ? natural.h * scale : 0;

  // Keep the photo covering the whole frame; offset is the image's top-left relative to the frame.
  const clamp = (x: number, y: number, w = drawW, h = drawH) => ({
    x: Math.min(0, Math.max(VIEW_WIDTH - w, x)),
    y: Math.min(0, Math.max(viewHeight - h, y)),
  });

  useEffect(() => {
    if (!natural) return;
    setOffset(current => {
      // Re-centre on first load; afterwards just keep the frame covered when zoom changes.
      const w = natural.w * base * zoom;
      const h = natural.h * base * zoom;
      const first = current.x === 0 && current.y === 0;
      return clamp(first ? (VIEW_WIDTH - w) / 2 : current.x, first ? (viewHeight - h) / 2 : current.y, w, h);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [natural, zoom]);

  const onPointerDown = (event: React.PointerEvent) => {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    if (!drag.current) return;
    setOffset(clamp(drag.current.ox + event.clientX - drag.current.x, drag.current.oy + event.clientY - drag.current.y));
  };
  const onPointerUp = () => { drag.current = null; };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = 12;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setOffset(clamp(offset.x + move[0], offset.y + move[1]));
  };

  const apply = () => {
    const img = imgRef.current;
    if (!img || !natural) return;
    const canvas = document.createElement('canvas');
    canvas.width = outputWidth;
    canvas.height = Math.round(outputWidth / aspect);
    const ctx = canvas.getContext('2d');
    if (!ctx) { setError('Could not process this image. Try another one.'); return; }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -offset.x / scale, -offset.y / scale, VIEW_WIDTH / scale, viewHeight / scale, 0, 0, canvas.width, canvas.height);
    onApply(canvas.toDataURL('image/jpeg', quality));
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-xs text-slate">Drag to reposition, use the slider to zoom.</p>
        <div
          tabIndex={0}
          role="application"
          aria-label="Photo frame. Use arrow keys to move the photo."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className="relative mx-auto mt-4 cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-surface-soft active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue"
          style={{ width: VIEW_WIDTH, height: viewHeight, maxWidth: '100%' }}
        >
          {src && (
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              onLoad={event => setNatural({ w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight })}
              onError={() => setError('This image could not be opened. Try a JPG, PNG or WebP.')}
              className="pointer-events-none absolute left-0 top-0 max-w-none"
              style={{ maxWidth: 'none', width: drawW || undefined, height: drawH || undefined, transform: `translate(${offset.x}px, ${offset.y}px)` }}
            />
          )}
        </div>
        <label className="mt-4 flex items-center gap-3 text-xs text-slate">
          <span className="w-10">Zoom</span>
          <input type="range" min={1} max={3} step={0.02} value={zoom} onChange={event => setZoom(Number(event.target.value))} aria-label="Zoom" className="flex-1" />
        </label>
        {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="button" onClick={apply} disabled={!natural}>Use photo</Button>
        </div>
      </div>
    </div>
  );
};
