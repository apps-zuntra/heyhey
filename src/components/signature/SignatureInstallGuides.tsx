import { Check, Copy, ExternalLink } from 'lucide-react';

export type SignatureGuideId = 'gmail' | 'outlook-new' | 'outlook-classic' | 'apple-mail';

export const SIGNATURE_INSTALL_GUIDES: Record<SignatureGuideId, {
  label: string;
  steps: string[];
  quirk: string;
  helpUrl: string;
}> = {
  gmail: {
    label: 'Gmail',
    steps: [
      'Select “Copy formatted signature” below.',
      'On a computer, open Gmail. Select Settings, then “See all settings”.',
      'On the General tab, scroll to Signature and select “Create new”. Name the signature.',
      'Click the signature box and paste. Keep the original formatting when the browser asks.',
      'Under Signature defaults, choose it for new emails and for replies or forwards.',
      'Scroll to the bottom and select “Save Changes”.',
    ],
    quirk: 'Gmail clips very long messages. Long reply chains may hide the signature behind “View entire message”.',
    helpUrl: 'https://support.google.com/mail/answer/8395',
  },
  'outlook-new': {
    label: 'New Outlook',
    steps: [
      'Select “Copy formatted signature” below.',
      'Open Settings, then Accounts → Signatures.',
      'Choose the email account if Outlook shows more than one.',
      'Select “Add signature”, give it a name, click the editing box, and paste.',
      'Choose whether to use it for new messages and for replies or forwards.',
      'Select “Save”.',
    ],
    quirk: 'Outlook may remove unsupported CSS. This signature uses tables and inline styles, but always send a test message.',
    helpUrl: 'https://support.microsoft.com/en-gb/outlook/mail/how-to-add-and-change-an-email-signature-in-outlook',
  },
  'outlook-classic': {
    label: 'Classic Outlook',
    steps: [
      'Select “Copy formatted signature” below, then open a new email in Outlook for Windows.',
      'On the Message tab, select Signature → Signatures.',
      'Choose the email account, select “New”, enter a signature name, and select OK.',
      'Click the Edit signature box and paste.',
      'Choose defaults for New messages and Replies/forwards.',
      'Select OK. The already-open message will not update; open another message to test it.',
    ],
    quirk: 'Classic Outlook uses the Word rendering engine and strips some CSS, especially modern spacing and image rules.',
    helpUrl: 'https://support.microsoft.com/en-au/outlook/mail/how-to-add-and-change-an-email-signature-in-outlook',
  },
  'apple-mail': {
    label: 'Apple Mail',
    steps: [
      'Select “Copy formatted signature” below.',
      'On a Mac, open Mail → Settings → Signatures.',
      'Choose the email account in the left column, select +, and name the signature.',
      'Clear “Always match my default message font” so Mail keeps the pasted design.',
      'Click the preview area and paste. Drag the signature to the account if it was created under All Signatures.',
      'Use “Choose Signature” to make it the account default, then close Settings.',
    ],
    quirk: 'Apple Mail dark mode can invert colours and logos. Test one message in both light and dark appearance.',
    helpUrl: 'https://support.apple.com/guide/mail/change-signatures-settings-cpmlprefsig/mac',
  },
};

interface SignatureInstallGuidesProps {
  active: SignatureGuideId;
  onActiveChange: (guide: SignatureGuideId) => void;
  onCopy: () => void;
  copied: boolean;
  copyDisabled?: boolean;
}

export function SignatureInstallGuides({ active, onActiveChange, onCopy, copied, copyDisabled }: SignatureInstallGuidesProps) {
  const guide = SIGNATURE_INSTALL_GUIDES[active];
  return (
    <div className="signature-install-guide">
      <div className="signature-guide-tabs" aria-label="Email client install guide">
        {(Object.keys(SIGNATURE_INSTALL_GUIDES) as SignatureGuideId[]).map((id) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => onActiveChange(id)}>{SIGNATURE_INSTALL_GUIDES[id].label}</button>
        ))}
      </div>
      <button type="button" className="signature-guide-copy-button" onClick={onCopy} disabled={copyDisabled}>
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? 'Formatted signature copied' : 'Copy formatted signature'}
      </button>
      <ol className="signature-guide-steps">
        {guide.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <div className="signature-guide-quirk"><strong>Before you finish</strong><p>{guide.quirk}</p></div>
      <a className="signature-guide-help" href={guide.helpUrl} target="_blank" rel="noreferrer">Open the official guide <ExternalLink size={13} /></a>
    </div>
  );
}

