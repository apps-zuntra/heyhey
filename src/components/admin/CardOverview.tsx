import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Copy, Download, Pencil, Share2, AlertCircle } from 'lucide-react';
import type { Employee, CompanySettings } from '../../types';
import { PublicCard } from '../card/PublicCard';
import Button from '../common/Button';
import { publicCardUrl } from '../../utils/presentation';
import { generateQrDataUrl, downloadQrCode } from '../../utils/qr';

interface CardOverviewProps {
  card: Employee;
  company: CompanySettings;
  onBack: () => void;
  onEdit: () => void;
  onShare: () => void;
  sharing?: boolean;
}

export function CardOverview({
  card,
  company,
  onBack,
  onEdit,
  onShare,
  sharing = false,
}: CardOverviewProps) {
  const [qr, setQr] = useState('');
  const [message, setMessage] = useState('');
  const url = publicCardUrl(card.slug);
  const isPublished = Boolean(card.is_active);

  useEffect(() => {
    let active = true;
    setQr('');
    if (isPublished) {
      generateQrDataUrl(url, { width: 320 })
        .then((value) => {
          if (active) setQr(value);
        })
        .catch(() => {
          if (active) setMessage('QR code could not be generated. You can still copy the link.');
        });
    }
    return () => {
      active = false;
    };
  }, [url, isPublished]);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setMessage('Card link copied to clipboard.');
    } catch {
      window.prompt('Copy your card link:', url);
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeft size={16} /> All cards
      </Button>

      <header className="flex flex-wrap gap-4 justify-between items-end">
        <div>
          <p className="eyebrow">
            {sharing ? 'Share your identity' : 'Card overview'}
          </p>
          <h1 className="text-3xl mt-2">{card.full_name || 'Your card'}</h1>
          <p className="text-sm text-slate mt-2 flex items-center gap-2">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                isPublished ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            {isPublished
              ? 'Published · Available at your public link'
              : 'Unpublished draft · Review and publish to enable sharing'}
          </p>
        </div>

        <div className="flex gap-2">
          {isPublished ? (
            <>
              <Button variant="secondary" onClick={onEdit}>
                <Pencil size={15} /> Edit card
              </Button>
              {!sharing && (
                <Button onClick={onShare}>
                  <Share2 size={15} /> Share
                </Button>
              )}
            </>
          ) : (
            <Button variant="primary" onClick={onEdit}>
              <Pencil size={15} /> Review & publish
            </Button>
          )}
        </div>
      </header>

      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <section className="card space-y-5">
          <h2 className="text-xl">
            {sharing ? 'A connection starts with a link' : 'Public identity'}
          </h2>

          {!isPublished && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
              <div>
                <strong className="font-semibold block mb-0.5">Card is unpublished</strong>
                This public link is currently inactive. Review your details and enable public access when you are ready to share.
              </div>
            </div>
          )}

          <p className="text-sm text-slate">
            {isPublished
              ? 'Share this link or QR code to let people save your contact and exchange details.'
              : 'The link destination below will become active once published.'}
          </p>

          <div className="rounded-xl border border-hairline bg-surface p-3 break-all text-sm font-mono text-ink">
            {url}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleCopyLink}>
              <Copy size={15} /> Copy link
            </Button>
            {isPublished && (
              <a
                className="btn btn-secondary"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open card <ArrowUpRight size={15} />
              </a>
            )}
          </div>

          {message && (
            <p role="status" className="text-sm text-slate">
              {message}
            </p>
          )}

          {isPublished ? (
            qr && (
              <div className="text-center border-t border-hairline pt-5">
                <img
                  src={qr}
                  alt={`Public card QR for ${card.full_name}`}
                  className="w-48 h-48 mx-auto"
                />
                <Button
                  variant="secondary"
                  onClick={() => downloadQrCode(qr, `${card.slug}-qr.png`)}
                >
                  <Download size={15} /> Download QR
                </Button>
                <p className="text-xs text-slate mt-3">
                  Public profile QR · Not an admission pass
                </p>
              </div>
            )
          ) : (
            <div className="text-center border-t border-hairline pt-5 opacity-70">
              <p className="text-xs text-slate">
                QR code and distribution assets will be generated once this card is published.
              </p>
            </div>
          )}
        </section>

        <section aria-label="Card preview" className="min-w-0">
          <p className="eyebrow text-center mb-3">Live card preview</p>
          <div className="max-w-[420px] mx-auto rounded-3xl border border-hairline overflow-hidden shadow-sm">
            <PublicCard
              slug={card.slug}
              isPreview
              previewEmployee={card}
              previewCompany={company}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
