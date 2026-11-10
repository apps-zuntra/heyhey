import { useMemo, useState } from 'react';
import { Mail, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import type { MemberRole, WorkspaceMember } from '../../types';
import Button from '../common/Button';
import Input from '../common/Input';

interface TeamAccessViewProps {
  members: WorkspaceMember[];
  currentRole: MemberRole;
  busy?: boolean;
  error?: string;
  onInvite: (email: string, role: Exclude<MemberRole, 'owner'>) => Promise<void>;
  onChangeRole: (member: WorkspaceMember, role: Exclude<MemberRole, 'owner'>) => Promise<void>;
  onRemove: (member: WorkspaceMember) => void;
}

export function TeamAccessView({ members, currentRole, busy, error, onInvite, onChangeRole, onRemove }: TeamAccessViewProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Exclude<MemberRole, 'owner'>>('member');
  const [submitting, setSubmitting] = useState(false);
  const canInvite = currentRole === 'owner' || currentRole === 'admin';
  const canManageRoles = currentRole === 'owner';
  const counts = useMemo(() => ({
    active: members.filter(member => member.status === 'active').length,
    pending: members.filter(member => member.status === 'pending').length,
  }), [members]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onInvite(email.trim(), role);
      setEmail('');
      setRole('member');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-5" aria-labelledby="workspace-access-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Workspace access</p>
          <h2 id="workspace-access-heading" className="mt-2 text-2xl text-ink">Members and roles</h2>
          <p className="mt-2 text-sm text-slate">Invite collaborators separately from the professional cards they manage.</p>
        </div>
        <div className="flex gap-2 text-xs text-slate" aria-label="Member summary">
          <span className="rounded-full border border-hairline bg-white px-3 py-1.5">{counts.active} active</span>
          {counts.pending > 0 && <span className="rounded-full border border-hairline bg-surface-yellow px-3 py-1.5">{counts.pending} pending</span>}
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      {canInvite ? (
        <form onSubmit={submit} className="card grid gap-3 md:grid-cols-[minmax(0,1fr)_10rem_auto] md:items-end">
          <Input label="Email address" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="teammate@company.com" />
          <Input as="select" label="Workspace role" value={role} onChange={event => setRole(event.target.value as Exclude<MemberRole, 'owner'>)}>
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </Input>
          <Button type="submit" disabled={submitting || busy || !email.trim()}><UserPlus size={16} /> {submitting ? 'Inviting…' : 'Invite member'}</Button>
        </form>
      ) : <p className="rounded-xl border border-hairline bg-white p-4 text-sm text-slate">Your member role can use workspace content, but only owners and admins can view or invite collaborators.</p>}

      {canInvite && <div className="overflow-hidden rounded-2xl border border-hairline bg-white">
        {busy ? <p role="status" className="p-6 text-sm text-slate">Loading workspace members…</p> : members.length === 0 ? (
          <div className="p-10 text-center"><Users className="mx-auto text-steel" /><p className="mt-3 text-sm text-slate">No workspace members have been added.</p></div>
        ) : members.map(member => (
          <article key={member.id} className="flex flex-col gap-4 border-b border-hairline p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="initial-avatar">{(member.user_name || member.user_email || '?').charAt(0).toUpperCase()}</span>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-medium text-ink">{member.user_name || member.user_email}</h3>
                <p className="flex items-center gap-1 truncate text-xs text-slate"><Mail size={12} /> {member.user_email}</p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-steel">{member.status === 'active' ? 'Active access' : 'Invitation pending'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {member.role === 'owner' ? <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs text-white"><ShieldCheck size={13} /> Owner</span> : <>
                <select aria-label={`Role for ${member.user_name || member.user_email}`} value={member.role} disabled={!canManageRoles || busy} onChange={event => void onChangeRole(member, event.target.value as Exclude<MemberRole, 'owner'>)} className="rounded-xl border border-hairline bg-white px-3 py-2 text-xs">
                  <option value="member">Member</option><option value="admin">Admin</option>
                </select>
                {canManageRoles && <Button variant="ghost" aria-label={`Remove ${member.user_name || member.user_email}`} onClick={() => onRemove(member)} disabled={busy}><Trash2 size={15} /></Button>}
              </>}
            </div>
          </article>
        ))}
      </div>}
    </section>
  );
}
