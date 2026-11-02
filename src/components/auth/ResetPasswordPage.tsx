import { useState } from 'react';
import { usePageTitle } from '../../hooks/usePageTitle';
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
  const { user, changePassword, recoverAccount, deleteAccount, authError } = useAuth();
  usePageTitle(user ? 'Account security — HeyHeyy' : 'Reset your password — HeyHeyy');
  const [email, setEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [replacementCode, setReplacementCode] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deletePassword, setDeletePassword] = useState('');

  return (
    <main className="min-h-screen bg-surface-yellow flex items-center justify-center p-6">
      <section className="bg-white rounded-3xl border border-hairline p-8 max-w-md w-full space-y-4">
        <h1 className="text-3xl">{user ? 'Account security' : 'Account access help'}</h1>
        {!user ? (
          replacementCode ? <><p className="text-green-700">Password updated. Save your new recovery code; the previous code no longer works.</p><div className="z-recovery-code">{replacementCode}</div><Button type="button" onClick={()=>void navigator.clipboard.writeText(replacementCode)}>Copy new code</Button><a href="/login" className="text-brand-blue">Continue to sign in</a></> :
          <form className="space-y-4" onSubmit={async e=>{e.preventDefault();if(password!==confirm){setError('The passwords do not match.');return;}setBusy(true);setError('');try{setReplacementCode(await recoverAccount(email,recoveryCode,password));}catch(err){setError(errorMessage(err));}finally{setBusy(false);}}}>
            <p className="text-sm text-slate">Use the private recovery code you saved when creating your account.</p>
            <Input label="Account email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/>
            <Input label="Recovery code" autoComplete="off" required value={recoveryCode} onChange={e=>setRecoveryCode(e.target.value.toUpperCase())}/>
            <Input label="New password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/>
            <Input label="Confirm new password" type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e=>setConfirm(e.target.value)}/>
            <Button type="submit" disabled={busy}>{busy?'Recovering…':'Reset password'}</Button>
            <a href="/login" className="block text-brand-blue">Return to sign in</a>
          </form>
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
        {user && <section className="mt-8 border-t border-hairline pt-6 space-y-3"><h2 className="text-lg text-red-800">Delete account</h2><p className="text-sm text-slate">Permanently removes your account and workspaces you own. Active paid subscriptions must be cancelled first.</p>{!deleteOpen ? <Button type="button" variant="ghost" className="text-red-700" onClick={()=>setDeleteOpen(true)}>Start account deletion</Button> : <form className="space-y-3" onSubmit={async event=>{event.preventDefault();if(deletePhrase!=='DELETE'){setError('Type DELETE exactly to continue.');return;}setBusy(true);setError('');try{await deleteAccount(deletePassword);window.location.assign('/');}catch(reason){setError(errorMessage(reason));setBusy(false);}}}><Input label="Type DELETE to confirm" value={deletePhrase} onChange={event=>setDeletePhrase(event.target.value)}/><Input label="Current password" type="password" autoComplete="current-password" value={deletePassword} onChange={event=>setDeletePassword(event.target.value)}/><div className="flex gap-2"><Button type="submit" disabled={busy||deletePhrase!=='DELETE'||!deletePassword} className="bg-red-700 text-white">{busy?'Deleting…':'Delete permanently'}</Button><Button type="button" variant="ghost" onClick={()=>{setDeleteOpen(false);setDeletePhrase('');setDeletePassword('');}}>Cancel</Button></div></form>}</section>}
      </section>
    </main>
  );
}
