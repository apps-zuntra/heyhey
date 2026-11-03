import React, { useEffect, useState } from 'react';
import { dataStore } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { errorMessage } from '../../lib/errors';
import { emailMatchesHint } from '../../utils/claim';
import Button from '../common/Button';
import Input from '../common/Input';

type Preview = { name: string; role: string; company: string; event: string; slug: string; email_hint: string };
type Step = 'loading' | 'invalid' | 'intro' | 'code' | 'account' | 'done';
const STORE = 'heyheyy.claim';

/** The page an attendee lands on from their email: confirm the mailbox with a code, sign in or sign up with that email, then the card is theirs. */
export const ClaimPage: React.FC<{ token: string }> = ({ token }) => {
  const { user, signIn, signUp, signOut } = useAuth();
  const [step, setStep] = useState<Step>('loading');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [code, setCode] = useState('');
  const [grant, setGrant] = useState('');
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [doneSlug, setDoneSlug] = useState('');

  useEffect(() => {
    let live = true;
    dataStore.claimPreview(token).then(result => { if (live) { setPreview(result); setFullName(result.name); setStep('intro'); } })
      .catch(() => { if (live) setStep('invalid'); });
    try { const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null'); if (saved?.token === token && typeof saved.grant === 'string') setGrant(saved.grant); } catch { /* optional */ }
    return () => { live = false; };
  }, [token]);

  useEffect(() => { if (cooldown <= 0) return; const t = window.setTimeout(() => setCooldown(cooldown - 1), 1000); return () => window.clearTimeout(t); }, [cooldown]);

  // Coming back (for example after the recovery code screen) with a verified code and a session: finish the claim.
  useEffect(() => {
    if (step === 'intro' && grant && user) { setStep('account'); }
  }, [step, grant, user]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true); setMessage('');
    try { await work(); } catch (error) { setMessage(errorMessage(error)); } finally { setBusy(false); }
  };

  const finish = async (useGrant: string) => {
    const result = await dataStore.completeClaim(token, useGrant);
    try { sessionStorage.removeItem(STORE); } catch { /* optional */ }
    setDoneSlug(result.slug); setStep('done');
  };

  const sendCode = () => run(async () => { await dataStore.requestClaimCode(token); setStep('code'); setCooldown(60); setMessage('We emailed a 6 digit code. It can take a minute to arrive.'); });

  const verify = () => run(async () => {
    const result = await dataStore.verifyClaimCode(token, code);
    if (!result.ok || !result.grant) { setMessage(result.message || 'That code is not right.'); return; }
    setGrant(result.grant);
    try { sessionStorage.setItem(STORE, JSON.stringify({ token, grant: result.grant })); } catch { /* optional */ }
    setStep('account');
  });

  const continueWithAccount = () => run(async () => {
    if (user) { await finish(grant); return; }
    if (preview && !emailMatchesHint(email, preview.email_hint)) { setMessage('Use the same email address this card was sent to.'); return; }
    if (mode === 'new') await signUp(email, password, fullName, undefined, 'business', 'individual');
    else await signIn(email, password);
    await finish(grant);
  });

  const shell = (children: React.ReactNode) => (
    <main className="min-h-screen bg-surface flex items-center justify-center p-6 font-sans">
      <section className="w-full max-w-md bg-white border border-hairline rounded-[32px] shadow-xl p-8 space-y-5">{children}</section>
    </main>
  );
  const note = message && <p role="status" className="text-sm text-slate">{message}</p>;

  if (step === 'loading') return shell(<p className="text-sm text-slate">Checking your link…</p>);
  if (step === 'invalid') return shell(<><h1 className="text-2xl font-semibold text-ink">This link is no longer valid</h1><p className="text-sm text-slate">It may have been used already or it has expired. Ask the organizer to send you a new one.</p></>);
  if (!preview) return null;

  if (step === 'intro') return shell(<>
    <p className="text-[11px] font-mono uppercase tracking-widest text-slate">{preview.event}</p>
    <h1 className="text-2xl font-semibold text-ink">A card is waiting for you, {preview.name}</h1>
    <p className="text-sm text-slate">The organizer made a digital business card for you{preview.company ? ` at ${preview.company}` : ''}. Claim it to add your photo and links, and keep using it for networking after the event.</p>
    <p className="text-sm text-slate">To keep it safe, we will email a 6 digit code to <strong>{preview.email_hint}</strong> before anything changes.</p>
    <Button type="button" disabled={busy} onClick={sendCode} className="w-full">{busy ? 'Sending…' : 'Email me a code'}</Button>
    {note}
  </>);

  if (step === 'code') return shell(<>
    <h1 className="text-2xl font-semibold text-ink">Enter your code</h1>
    <p className="text-sm text-slate">We sent a 6 digit code to {preview.email_hint}. It expires in 10 minutes.</p>
    <Input label="6 digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" />
    <Button type="button" disabled={busy || code.length !== 6} onClick={verify} className="w-full">{busy ? 'Checking…' : 'Confirm'}</Button>
    <Button type="button" variant="ghost" disabled={busy || cooldown > 0} onClick={sendCode} className="w-full">{cooldown > 0 ? `Send a new code in ${cooldown}s` : 'Send a new code'}</Button>
    {note}
  </>);

  if (step === 'account') return shell(<>
    <h1 className="text-2xl font-semibold text-ink">{user ? 'Almost done' : 'Create your account'}</h1>
    {user ? (
      <>
        <p className="text-sm text-slate">You are signed in as <strong>{user.email}</strong>. The card moves to this account. It must be the account that uses the email this card was sent to.</p>
        <Button type="button" disabled={busy} onClick={continueWithAccount} className="w-full">{busy ? 'Claiming…' : 'Claim my card'}</Button>
        <Button type="button" variant="ghost" onClick={() => void signOut()} className="w-full">Use a different account</Button>
      </>
    ) : (
      <>
        <p className="text-sm text-slate">Your email is confirmed. {mode === 'new' ? 'Create an account with the same email to own your card.' : 'Sign in with the same email to own your card.'}</p>
        {mode === 'new' && <Input label="Full name" value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" />}
        <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder={preview.email_hint} />
        <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'new' ? 'new-password' : 'current-password'} />
        <Button type="button" disabled={busy || !email || !password || (mode === 'new' && !fullName.trim())} onClick={continueWithAccount} className="w-full">{busy ? 'Working…' : mode === 'new' ? 'Create account and claim card' : 'Sign in and claim card'}</Button>
        <Button type="button" variant="ghost" onClick={() => { setMode(mode === 'new' ? 'existing' : 'new'); setMessage(''); }} className="w-full">{mode === 'new' ? 'I already have an account' : 'Create a new account instead'}</Button>
      </>
    )}
    {note}
  </>);

  return shell(<>
    <h1 className="text-2xl font-semibold text-ink">It is yours</h1>
    <p className="text-sm text-slate">Your card now lives in your account. Add a photo, your links and your bio, then use it everywhere.</p>
    <a className="block text-center rounded-xl bg-ink text-white py-3 text-sm font-semibold" href="/admin">Open my dashboard</a>
    <a className="block text-center text-sm underline text-slate" href={`/card/${encodeURIComponent(doneSlug)}`}>View my card</a>
  </>);
};
