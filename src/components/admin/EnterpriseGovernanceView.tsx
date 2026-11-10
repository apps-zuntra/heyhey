import { ShieldCheck, LockKeyhole, Building2, ArrowUpRight } from 'lucide-react';
import type { CompanySettings, Department, MemberRole, WorkspaceMember } from '../../types';
import { TeamAccessView } from './TeamAccessView';

interface Props {
  company: CompanySettings;
  departments: Department[];
  members: WorkspaceMember[];
  currentRole: MemberRole;
  membersBusy?: boolean;
  membersError?: string;
  onInvite: (email: string, role: Exclude<MemberRole, 'owner'>) => Promise<void>;
  onChangeRole: (member: WorkspaceMember, role: Exclude<MemberRole, 'owner'>) => Promise<void>;
  onRemove: (member: WorkspaceMember) => void;
}

export function EnterpriseGovernanceView({ company, departments, members, currentRole, membersBusy, membersError, onInvite, onChangeRole, onRemove }: Props) {
  return <div className="space-y-8 max-w-5xl">
    <header><p className="eyebrow">Workspace administration</p><h1 className="text-3xl mt-2">Access & governance</h1><p className="text-sm text-slate mt-2">Access controls and capability availability for {company.company_name || 'your workspace'}.</p></header>
    <TeamAccessView members={members} currentRole={currentRole} busy={membersBusy} error={membersError} onInvite={onInvite} onChangeRole={onChangeRole} onRemove={onRemove}/>
    <section className="card"><div className="flex items-start gap-4"><div className="initial-avatar"><LockKeyhole size={20}/></div><div><h2 className="text-xl">Account security</h2><p className="text-sm text-slate leading-relaxed mt-2">Workspace roles are validated by the server on every protected read and write. Card profiles remain separate from sign-in access.</p><a href="/account/security" className="btn btn-secondary mt-5">Manage your password <ArrowUpRight size={15}/></a></div></div></section>
    <div className="grid sm:grid-cols-2 gap-4"><section className="card"><Building2 size={22} className="text-brand-blue"/><h2 className="text-lg mt-3">Organization structure</h2><p className="text-sm text-slate mt-2">{departments.length} {departments.length === 1 ? 'department' : 'departments'} organize cards in this workspace. Departments are organizational groups, not access roles.</p></section><section className="card"><ShieldCheck size={22} className="text-brand-blue"/><h2 className="text-lg mt-3">Public card controls</h2><p className="text-sm text-slate mt-2">Choose contact visibility in each card's editor. Unpublish a card to remove its public availability.</p></section></div>
    <section className="card"><h2 className="text-lg">Enterprise identity</h2><p className="text-sm text-slate mt-2 leading-relaxed">SSO, SCIM provisioning, and domain verification require a configured identity provider. They remain unavailable until that provider is connected; no simulated controls are shown.</p></section>
  </div>;
}
