import React, { useState } from 'react';
import { Check, Pipette } from 'lucide-react';
import { accentFromImage, normalizeAccent } from '../../utils/accent';
import { CARD_PALETTES, cleanPalette, paletteFromAccent, type CardPalette } from '../../utils/palettes';

export interface PaletteChoice { accent: string; palette: CardPalette | null }
interface AccentPickerProps {
  value: string;
  palette?: CardPalette | null;
  /** Workspace brand colour shown when no palette or accent is chosen. */
  brandColor?: string;
  onChange: (next: PaletteChoice) => void;
  /** Cover (or portrait) photo to take a colour from. */
  photoUrl?: string;
}

const chip = (p: CardPalette) => ({ background: `conic-gradient(from 200deg, ${p.accent} 0 50%, ${p.background} 50% 78%, ${p.ink} 78% 100%)` });

/** Pick a whole palette in one tap: buttons and icons, background and text change together. */
export const AccentPicker: React.FC<AccentPickerProps> = ({ value, palette, brandColor, onChange, photoUrl }) => {
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState('');
  const current = cleanPalette(palette);
  const accent = normalizeAccent(value);
  const brand = normalizeAccent(brandColor);
  const activeId = current ? CARD_PALETTES.find(p => p.accent === current.accent && p.background === current.background && p.ink === current.ink)?.id : undefined;
  const isCustom = Boolean(current) && !activeId;
  const choose = (p: CardPalette | null) => onChange({ accent: p?.accent ?? '', palette: p });
  const matchPhoto = async () => {
    setMatching(true); setMatchError('');
    const colour = await accentFromImage(photoUrl || '');
    setMatching(false);
    const next = paletteFromAccent(colour);
    if (next) choose(next); else setMatchError('Could not read colours from this photo. Pick a palette instead.');
  };
  return (
    <div>
      <label className="form-label mb-0.5">Colour palette</label>
      <p className="mb-2 text-[11px] text-slate">One tap restyles the buttons, icons, background and text on this card.</p>
      <div role="radiogroup" aria-label="Colour palette" className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6">
        {brand && (
          <button type="button" role="radio" aria-checked={!current && !accent} onClick={() => choose(null)} className="group flex flex-col items-center gap-1" title="Use brand colour">
            <span className={`grid h-11 w-11 place-items-center rounded-full border-2 ${!current && !accent ? 'border-ink ring-2 ring-ink/20' : 'border-white shadow-sm ring-1 ring-black/10'}`} style={{ background: brand }}>
              {!current && !accent && <Check size={16} className="text-white" aria-hidden="true" />}
            </span>
            <span className="text-[10px] font-medium text-slate">Brand</span>
          </button>
        )}
        {CARD_PALETTES.map(p => (
          <button key={p.id} type="button" role="radio" aria-checked={activeId === p.id} aria-label={p.name} title={p.name} onClick={() => choose(p)} className="flex flex-col items-center gap-1">
            <span className={`grid h-11 w-11 place-items-center rounded-full border-2 transition-transform hover:scale-105 ${activeId === p.id ? 'border-ink ring-2 ring-ink/20' : 'border-white shadow-sm ring-1 ring-black/10'}`} style={chip(p)}>
              {activeId === p.id && <Check size={16} className="rounded-full bg-white/90 p-0.5 text-ink" aria-hidden="true" />}
            </span>
            <span className="text-[10px] font-medium text-slate">{p.name}</span>
          </button>
        ))}
        <label title="Pick any colour" className="flex cursor-pointer flex-col items-center gap-1">
          <span className={`relative grid h-11 w-11 place-items-center overflow-hidden rounded-full border-2 ${isCustom ? 'border-ink ring-2 ring-ink/20' : 'border-white shadow-sm ring-1 ring-black/10'}`}
            style={isCustom && current ? chip(current) : { background: 'conic-gradient(#e2553f,#d97706,#a3c928,#0f766e,#2563eb,#6d4fd6,#be185d,#e2553f)' }}>
            <input type="color" value={current?.accent || accent || brand || '#2563eb'} onChange={event => choose(paletteFromAccent(event.target.value))} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Custom colour" />
          </span>
          <span className="text-[10px] font-medium text-slate">Custom</span>
        </label>
        {photoUrl && (
          <button type="button" onClick={matchPhoto} disabled={matching} className="flex flex-col items-center gap-1 disabled:opacity-60" title="Build a palette from your photo">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-dashed border-ink/40 bg-white text-ink"><Pipette size={16} aria-hidden="true" /></span>
            <span className="text-[10px] font-medium text-slate">{matching ? 'Reading…' : 'From photo'}</span>
          </button>
        )}
      </div>
      {matchError && <p role="alert" className="mt-2 text-[11px] text-red-600">{matchError}</p>}
    </div>
  );
};
