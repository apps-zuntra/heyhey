import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { approximateSignatureClient, type SignatureClientPreview } from '../../utils/signature-client-preview';

const CLIENTS: { id: SignatureClientPreview; label: string }[] = [
  { id: 'live', label: 'Live' },
  { id: 'gmail', label: 'Gmail' },
  { id: 'outlook', label: 'Outlook' },
  { id: 'dark', label: 'Dark mode' },
];

export function ClientTestRenderPanel({ html, empty }: { html: string; empty?: string }) {
  const [client, setClient] = useState<SignatureClientPreview>('live');
  const rendered = useMemo(() => approximateSignatureClient(html, client), [html, client]);
  return (
    <>
      <div className="signature-client-tabs" aria-label="Client test render">
        {CLIENTS.map((item) => <button key={item.id} type="button" aria-pressed={client === item.id} onClick={() => setClient(item.id)}>{item.label}</button>)}
      </div>
      <p className="signature-client-note" aria-live="polite">
        {client === 'live' ? 'Editor preview using the current browser.' : `${CLIENTS.find((item) => item.id === client)?.label} approximation — send a real test email before rollout.`}
      </p>
      <div className="signature-preview__canvas" data-client={client}>
        <div className="signature-preview__paper">
          {html ? <div dangerouslySetInnerHTML={{ __html: rendered }} /> : <p>{empty || 'Add a cardholder to preview a signature.'}</p>}
        </div>
      </div>
      <div className="signature-preview__caption"><Check size={16} /><span>{client === 'live' ? 'Links open the cardholder’s current contact details.' : 'Approximation applies common client restrictions to the generated HTML.'}</span></div>
    </>
  );
}

