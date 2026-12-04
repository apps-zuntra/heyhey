import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Smartphone, KeyRound, User, Building, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { ACCOUNT_TYPES, type AccountMode } from '../../utils/account';
import Button from '../common/Button';

interface PhoneOtpFormProps {
  onSuccess: () => void;
  initialAccountMode?: AccountMode;
}

type Step = 'phone' | 'code' | 'name';

const inputClass =
  'w-full h-11 pl-9 pr-3 text-xs bg-white border border-hairline rounded-xl focus:outline-hidden focus:border-ink text-ink';
const RESEND_SECONDS = 30;

/**
 * Sign in or sign up with a mobile number and a 6-digit SMS code.
 * Uses the same SMS code as the HeyHeyy mobile app (Supabase Auth + the shared Send SMS hook).
 */
export const PhoneOtpForm: React.FC<PhoneOtpFormProps> = ({ onSuccess, initialAccountMode = 'individual' }) => {
  const { sendPhoneCode, verifyPhoneCode, completePhoneSignup } = useAuth();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [accountMode, setAccountMode] = useState<AccountMode>(initialAccountMode);
  const [workspaceName, setWorkspaceName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  useEffect(() => {
    if (step === 'code') codeRef.current?.focus();
  }, [step]);

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      const normalized = await sendPhoneCode(phone);
      setSentTo(normalized);
      setCode('');
      setInfo(`We sent a 6-digit code to ${normalized.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2')}.`);
      setSecondsLeft(RESEND_SECONDS);
      setStep('code');
    });

  const checkCode = (value = code) =>
    run(async () => {
      const result = await verifyPhoneCode(sentTo, value);
      if (result.needsName) {
        setInfo('Number verified. Tell us a little about you to finish.');
        setStep('name');
      } else {
        onSuccess();
      }
    });

  const finishSignup = () =>
    run(async () => {
      if (!fullName.trim()) throw new Error('Enter your full name.');
      if (accountMode === 'company' && !workspaceName.trim()) throw new Error('Enter your organisation name.');
      await completePhoneSignup(
        fullName.trim(),
        accountMode === 'company' ? workspaceName.trim() : undefined,
        'business',
        accountMode,
      );
      onSuccess();
    });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (step === 'phone') void sendCode();
    else if (step === 'code') void checkCode();
    else void finishSignup();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-start gap-2">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {info && !error && (
        <div className="p-3 bg-[#F0FDF4] border border-[#86EFAC] rounded-xl text-xs text-[#15803D] flex items-start gap-2">
          <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
          <span>{info}</span>
        </div>
      )}

      {step === 'phone' && (
        <div>
          <label className="block text-xs font-semibold text-ink mb-1" htmlFor="phone-number">
            Mobile number *
          </label>
          <div className="relative flex">
            <span className="inline-flex items-center gap-1.5 h-11 pl-3 pr-2 text-xs font-semibold text-ink bg-surface-soft border border-r-0 border-hairline rounded-l-xl">
              <Smartphone size={14} className="text-steel" />
              +91
            </span>
            <input
              id="phone-number"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
              className="w-full h-11 px-3 text-xs bg-white border border-hairline rounded-r-xl focus:outline-hidden focus:border-ink text-ink"
            />
          </div>
          <p className="text-[11px] text-steel mt-1.5">We'll text you a 6-digit code. New here? This also creates your account.</p>
        </div>
      )}

      {step === 'code' && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-ink" htmlFor="sms-code">
              6-digit code *
            </label>
            <button
              type="button"
              onClick={() => { setStep('phone'); setInfo(null); setError(null); }}
              className="text-[11px] text-brand-blue hover:underline cursor-pointer"
            >
              Change number
            </button>
          </div>
          <div className="relative">
            <input
              id="sms-code"
              ref={codeRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                setCode(value);
                if (value.length === 6 && !busy) void checkCode(value);
              }}
              placeholder="123456"
              className={`${inputClass} tracking-[0.4em] font-mono`}
            />
            <KeyRound size={14} className="absolute left-3 top-3.5 text-steel" />
          </div>
          <div className="text-[11px] text-steel mt-1.5">
            {secondsLeft > 0 ? (
              <span>Resend code in {secondsLeft}s</span>
            ) : (
              <button type="button" onClick={() => void sendCode()} disabled={busy} className="text-brand-blue hover:underline cursor-pointer disabled:opacity-50">
                Resend code
              </button>
            )}
          </div>
        </div>
      )}

      {step === 'name' && (
        <>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1" htmlFor="phone-full-name">
              Full Name *
            </label>
            <div className="relative">
              <input
                id="phone-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Morgan"
                className={inputClass}
              />
              <User size={14} className="absolute left-3 top-3.5 text-steel" />
            </div>
          </div>

          <fieldset className="pt-2 border-t border-hairline">
            <legend className="block text-xs font-medium text-charcoal mb-2">Account type</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(['individual', 'company'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={accountMode === mode}
                  onClick={() => setAccountMode(mode)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                    accountMode === mode ? 'border-brand-blue bg-brand-blue/5 ring-1 ring-brand-blue' : 'border-hairline hover:bg-surface'
                  }`}
                >
                  <span className="block text-xs font-semibold text-ink">{ACCOUNT_TYPES[mode].label}</span>
                  <span className="block text-[11px] text-slate mt-1 leading-snug">{ACCOUNT_TYPES[mode].summary}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {accountMode === 'company' && (
            <div>
              <label className="block text-xs font-medium text-charcoal mb-1" htmlFor="phone-org-name">
                Organisation name *
              </label>
              <div className="relative">
                <input
                  id="phone-org-name"
                  type="text"
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="e.g. Acme Corp, Riverside University"
                  className={inputClass}
                />
                <Building size={14} className="absolute left-3 top-3.5 text-steel" />
              </div>
            </div>
          )}
        </>
      )}

      <Button
        type="submit"
        disabled={busy}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-ink hover:bg-charcoal text-white text-xs font-semibold uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-50 mt-2"
      >
        <span>
          {busy
            ? 'Please wait...'
            : step === 'phone'
            ? 'Send code'
            : step === 'code'
            ? 'Verify & continue'
            : 'Create account'}
        </span>
        <ArrowRight size={14} />
      </Button>
    </form>
  );
};

export default PhoneOtpForm;
