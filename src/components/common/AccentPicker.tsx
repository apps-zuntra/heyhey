import React, { useState } from 'react';
import { Pipette } from 'lucide-react';
import { ACCENT_SWATCHES, accentFromImage, normalizeAccent } from '../../utils/accent';

interface AccentPickerProps {
  value: string;
  /** Workspace brand colour shown when no per-card accent is chosen. */
  brandColor?: string;
  onChange: (value: string) => void;
  /** Cover (or portrait) photo to take a colour from. */
  photoUrl?: string;
}

/** One colour decision per card: pick a swatch, or any custom colour. */
export const AccentPicker: React.FC<AccentPickerProps> = ({ value, brandColor, onChange, photoUrl }) => {
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState('');
  const matchPhoto = async () => {
    setMatching(true); setMatchError('');
    const colour = await accentFromImage(photoUrl || '');
    setMatching(false);
    if (colour) onChange(colour); else setMatchError('Could not read colours from this photo. Pick a swatch instead.');
  };
  const current = normalizeAccent(value);
  const brand = normalizeAccent(brandColor);
  const isCustom = Boolean(current) && !ACCENT_SWATCHES.some(swatch => swatch.value === current);
  const selectedName = current
    ? ACCENT_SWATCHES.find(swatch => swatch.value === current)?.name || 'Custom'
    : brand ? 'Brand' : 'Default';
  return (
    <div>
      <label className="form-label mb-0.5">Accent colour</label>
      <p className="mb-2 text-[11px] text-slate">Choose one colour; the card tunes it automatically for buttons, text, icons and dark surfaces.</p>
      <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap items-center gap-2">
        {brand && (
          <button
            type="button" role="radio" aria-checked={!current} title="Use brand colour" aria-label="Use brand colour"
            onClick={() => onChange('')}
            className={`h-9 rounded-full border px-3 text-[11px] font-semibold ${!current ? 'border-ink ring-2 ring-ink/20' : 'border-hairline text-slate'}`}
          >
            <span className="mr-1.5 inline-block h-3 w-3 rounded-full align-[-2px]" style={{ background: brand }} />Brand
          </button>
        )}
        {photoUrl && (
          <button type="button" onClick={matchPhoto} disabled={matching} title="Take the colour from your photo" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-white px-3 text-[11px] font-semibold text-ink hover:border-ink disabled:opacity-60">
            <Pipette size={13} aria-hidden="true" />{matching ? 'Reading…' : 'Match my photo'}
          </button>
        )}
        {ACCENT_SWATCHES.map(swatch => (
          <button
            key={swatch.value} type="button" role="radio" aria-checked={current === swatch.value}
            title={swatch.name} aria-label={swatch.name}
            onClick={() => onChange(swatch.value)}
            className={`h-9 w-9 rounded-full border-2 transition-transform hover:scale-105 ${current === swatch.value ? 'border-ink ring-2 ring-ink/20' : 'border-white shadow-sm ring-1 ring-black/10'}`}
            style={{ background: swatch.value }}
          />
        ))}
        <label
          title="Custom colour"
          className={`relative grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full border-2 text-[10px] font-semibold ${isCustom ? 'border-ink ring-2 ring-ink/20' : 'border-white shadow-sm ring-1 ring-black/10'}`}
          style={{ background: isCustom ? current : 'conic-gradient(#e2553f,#d97706,#a3c928,#0f766e,#2563eb,#6d4fd6,#be185d,#e2553f)' }}
        >
          <span className="sr-only">Custom colour</span>
          <input type="color" value={current || brand || '#2563eb'} onChange={event => onChange(event.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Custom colour" />
        </label>
      </div>
      <p aria-live="polite" className="mt-2 text-[11px] font-medium text-slate">Selected: {selectedName}</p>
      {matchError && <p role="alert" className="mt-2 text-[11px] text-red-600">{matchError}</p>}
    </div>
  );
};
