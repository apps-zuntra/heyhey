import React, { useState } from 'react';
import { useAuth } from '../../lib/auth';
import Button from '../common/Button';

/** Shown once after sign-up. The code is the only way to recover the account, so
 *  the user must confirm they saved it before continuing to the workspace. */
export const RecoveryCodeGate: React.FC = () => {
  const { pendingRecoveryCode, dismissRecoveryCode } = useAuth();
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!pendingRecoveryCode) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(pendingRecoveryCode); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <main className="min-h-screen bg-surface flex items-center justify-center p-6 font-sans">
      <section className="w-full max-w-md bg-white border border-hairline rounded-[32px] shadow-xl p-8 space-y-5 text-center">
        <h1 className="text-2xl font-semibold text-ink">Save your recovery code</h1>
        <p className="text-sm text-slate">If you forget your password, this code is the only way to get back into your account. We can't show it again.</p>
        <div className="z-recovery-code select-all font-mono text-lg tracking-wider break-all rounded-xl bg-surface-soft p-4" data-testid="recovery-code">{pendingRecoveryCode}</div>
        <Button type="button" variant="ghost" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy code'}</Button>
        <label className="flex items-start gap-2 text-left text-xs text-ink">
          <input type="checkbox" checked={saved} onChange={e => setSaved(e.target.checked)} className="mt-0.5" />
          <span>I've saved my recovery code somewhere safe.</span>
        </label>
        <Button type="button" disabled={!saved} onClick={() => { dismissRecoveryCode(); window.history.replaceState({}, '', '/admin'); window.dispatchEvent(new PopStateEvent('popstate')); }}>
          Continue to workspace
        </Button>
      </section>
    </main>
  );
};
