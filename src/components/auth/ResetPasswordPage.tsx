import { useState } from 'react';
import { useAuth } from '../../lib/auth';
import { errorMessage } from '../../lib/errors';
import Button from '../common/Button';
import Input from '../common/Input';

/**
 * Change Password page — works for a logged-in user who wants to update their password.
 * Uses our secure zuntra_change_password RPC: requires the current password for verification.
 * Automatically revokes all other sessions after a successful change.
 */
export function ResetPasswordPage() {
  const { user, changePassword, authError } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <main className="min-h-screen bg-surface-yellow flex items-center justify-center p-6">
      <section className="bg-white rounded-3xl border border-hairline p-8 max-w-md w-full space-y-4">
        <h1 className="text-3xl">Change password</h1>
        {!user ? (
          <>
            <p>You must be signed in to change your password.</p>
            <a href="/login" className="text-brand-blue">Return to sign in</a>
          </>
        ) : success ? (
          <>
            <p className="text-green-700">Password updated successfully. All other devices have been signed out.</p>
            <a href="/admin" className="text-brand-blue">Back to dashboard</a>
          </>
        ) : (
          <form
            className="space-y-4"
            onSubmit={async e => {
              e.preventDefault();
              if (password !== confirm) { setError('The passwords do not match.'); return; }
              if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
              setBusy(true); setError('');
              try {
                await changePassword(oldPassword, password);
                setSuccess(true);
              } catch (err) {
                setError(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Input label="Current password" type="password" autoComplete="current-password" required value={oldPassword} onChange={e => setOldPassword(e.target.value)} />
            <Input label="New password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
            <Input label="Confirm new password" type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e => setConfirm(e.target.value)} />
            <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</Button>
          </form>
        )}
        {(error || authError) && <p role="alert" className="text-red-700">{error || authError}</p>}
      </section>
    </main>
  );
}
