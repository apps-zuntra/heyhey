import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Crown, 
  ShieldCheck, 
  User, 
  Mail, 
  Calendar, 
  Trash2, 
  Check, 
  X, 
  AlertCircle,
  Info
} from 'lucide-react';
import { Organization, WorkspaceMember, MemberRole, UserProfile } from '../../types';
import { dataStore } from '../../lib/store';

interface TeamMembersViewProps {
  currentOrg: Organization;
  currentUser: UserProfile;
  onRefreshWorkspace: () => void;
}

export const TeamMembersView: React.FC<TeamMembersViewProps> = ({
  currentOrg,
  currentUser,
  onRefreshWorkspace
}) => {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Invite Form State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<MemberRole>('member');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const data = await dataStore.getWorkspaceMembers(currentOrg.id);
      setMembers(data);
    } catch (err) {
      console.error('Failed to load workspace members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [currentOrg.id]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await dataStore.inviteWorkspaceMember(
        currentOrg.id,
        inviteEmail.trim(),
        inviteRole,
        inviteName.trim() || undefined
      );

      setSuccessMessage(`Invitation successfully sent to ${inviteEmail}!`);
      setInviteEmail('');
      setInviteName('');
      setInviteRole('member');
      await loadMembers();
      onRefreshWorkspace();

      setTimeout(() => {
        setInviteModalOpen(false);
        setSuccessMessage(null);
      }, 1200);
    } catch (err: unknown) {
      setErrorMessage((err as Error)?.message || 'Failed to send invite.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (memberId: string, newRole: MemberRole) => {
    try {
      await dataStore.updateWorkspaceMemberRole(memberId, newRole);
      await loadMembers();
    } catch (err: unknown) {
      alert((err as Error)?.message || 'Failed to update member role');
    }
  };

  const handleRemoveMember = async (member: WorkspaceMember) => {
    if (member.role === 'owner') {
      alert('The workspace owner cannot be removed.');
      return;
    }

    const confirm = window.confirm(
      `Revoke ${member.user_name || member.user_email}'s access to "${currentOrg.name}"?`
    );
    if (!confirm) return;

    try {
      await dataStore.removeWorkspaceMember(member.id);
      await loadMembers();
      onRefreshWorkspace();
    } catch (err: unknown) {
      alert((err as Error)?.message || 'Failed to remove member');
    }
  };

  const currentMember = members.find(m => m.user_id === currentUser.id);
  const isOwnerOrAdmin = currentMember?.role === 'owner' || currentMember?.role === 'admin' || currentOrg.owner_id === currentUser.id;

  const getRoleBadge = (role: MemberRole) => {
    switch (role) {
      case 'owner':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[#141413] text-[#FAF9F5] border border-[#252320]">
            <Crown size={12} className="text-[#E6B447]" />
            OWNER
          </span>
        );
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[#059669]/10 text-[#059669] border border-[#059669]/20">
            <ShieldCheck size={12} />
            ADMIN
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[#F5F0E8] text-[#6C6A64] border border-[#E6DFD8]">
            <User size={12} />
            MEMBER
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DFD8] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[#FAF9F5] border border-[#E6DFD8] text-[#8E8B82] font-semibold">
              Multi-Tenant Collaboration
            </span>
            <span className="text-[11px] font-mono text-[#6C6A64]">
              Workspace: <strong className="text-[#141413]">{currentOrg.name}</strong>
            </span>
          </div>
          <h1 className="font-serif text-2xl lg:text-3xl text-[#141413] tracking-tight">
            Team & Workspace Members
          </h1>
          <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
            Invite colleagues by email and grant granular access (Owner, Admin, Member) to manage cards, passes, and leads.
          </p>
        </div>

        {isOwnerOrAdmin && (
          <button
            onClick={() => {
              setInviteModalOpen(true);
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141413] hover:bg-[#252320] text-[#FAF9F5] text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer shrink-0"
          >
            <UserPlus size={15} />
            <span>Invite Team Member</span>
          </button>
        )}
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center justify-between text-[#8E8B82] mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">Active Seats</span>
            <Users size={16} className="text-[#CC785C]" />
          </div>
          <div className="font-serif text-2xl font-semibold text-[#141413]">
            {members.length} <span className="text-xs font-sans text-[#8E8B82] font-normal">collaborator{members.length === 1 ? '' : 's'}</span>
          </div>
          <p className="text-[11px] text-[#6C6A64] mt-1">
            Plan limit: {currentOrg.plan_tier === 'enterprise' ? 'Unlimited' : currentOrg.plan_tier === 'pro' ? '25 seats' : '5 seats'}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center justify-between text-[#8E8B82] mb-2">
            <span className="text-xs font-mono uppercase tracking-wider">Your Role</span>
            <ShieldCheck size={16} className="text-[#059669]" />
          </div>
          <div className="font-serif text-2xl font-semibold text-[#141413] capitalize">
            {currentMember?.role || (currentOrg.owner_id === currentUser.id ? 'Owner' : 'Member')}
          </div>
          <p className="text-[11px] text-[#6C6A64] mt-1">
            Logged in as <strong className="text-[#141413]">{currentUser.full_name}</strong>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#6C6A64] mb-2">
            <Info size={14} className="text-[#CC785C]" />
            <span>Role Permissions</span>
          </div>
          <div className="text-[11px] text-[#6C6A64] space-y-1">
            <div><strong className="text-[#141413]">Owner:</strong> Workspace settings, billing, full control.</div>
            <div><strong className="text-[#141413]">Admin:</strong> Edit branding, invite members, manage all cards.</div>
            <div><strong className="text-[#141413]">Member:</strong> Create and update assigned cards & leads.</div>
          </div>
        </div>
      </div>

      {/* Members List Table */}
      <div className="bg-white border border-[#E6DFD8] rounded-2xl overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-[#E6DFD8] bg-[#FAF9F5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-[#CC785C]" />
            <h2 className="font-serif text-sm font-semibold text-[#141413]">
              Workspace Roster ({members.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[#8E8B82]">
            Scoped to /{currentOrg.slug}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-[#8E8B82]">
            Loading workspace team members...
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#8E8B82]">
            No members found in this workspace.
          </div>
        ) : (
          <div className="divide-y divide-[#E6DFD8]">
            {members.map((member) => {
              const isCurrentUser = member.user_id === currentUser.id;
              const isOwner = member.role === 'owner';

              return (
                <div 
                  key={member.id} 
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F5]/70 transition-colors"
                >
                  {/* User Profile Info */}
                  <div className="flex items-center gap-3 min-w-0">
                    {member.user_avatar ? (
                      <img
                        src={member.user_avatar}
                        alt={member.user_name || member.user_email}
                        className="w-10 h-10 rounded-full object-cover border border-[#E6DFD8] bg-white shadow-2xs shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-sm font-semibold shrink-0">
                        {(member.user_name || member.user_email).charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#141413] truncate">
                          {member.user_name || member.user_email.split('@')[0]}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-[#CC785C]/10 text-[#CC785C] border border-[#CC785C]/20 font-bold">
                            You
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#6C6A64] mt-0.5">
                        <span className="flex items-center gap-1 truncate">
                          <Mail size={11} className="text-[#8E8B82]" />
                          {member.user_email}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-[#8E8B82] font-mono text-[10px]">
                          <Calendar size={11} />
                          {new Date(member.invited_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Role Controls and Actions */}
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    {getRoleBadge(member.role)}

                    {/* Change Role Selector (only accessible to Owners or Admins, cannot change Owner role) */}
                    {isOwnerOrAdmin && !isOwner && (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value as MemberRole)}
                        className="text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg px-2.5 py-1.5 text-[#141413] focus:outline-hidden focus:border-[#CC785C] cursor-pointer"
                        title="Change Member Role"
                      >
                        <option value="admin">Promote to Admin</option>
                        <option value="member">Set as Member</option>
                      </select>
                    )}

                    {/* Remove Member Button */}
                    {isOwnerOrAdmin && !isOwner && !isCurrentUser && (
                      <button
                        onClick={() => handleRemoveMember(member)}
                        className="p-1.5 rounded-lg text-[#8E8B82] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                        title="Remove member from workspace"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Invite Member Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E6DFD8] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD8] bg-[#FAF9F5]">
              <div className="flex items-center gap-2">
                <UserPlus size={18} className="text-[#CC785C]" />
                <h3 className="font-serif text-lg text-[#141413]">
                  Invite to {currentOrg.name}
                </h3>
              </div>
              <button
                onClick={() => setInviteModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6C6A64] hover:text-[#141413] hover:bg-[#EFE9DE] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="p-6 space-y-4">
              {errorMessage && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div className="p-3 bg-[#F0FDF4] border border-[#86EFAC] rounded-xl text-xs text-[#15803D] flex items-center gap-2">
                  <Check size={15} className="shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Full Name (Optional)
                </label>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-2">
                  Role & Permissions *
                </label>
                <div className="space-y-2">
                  <label 
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      inviteRole === 'member'
                        ? 'border-[#CC785C] bg-[#FAF9F5]'
                        : 'border-[#E6DFD8] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="member"
                      checked={inviteRole === 'member'}
                      onChange={() => setInviteRole('member')}
                      className="mt-0.5 text-[#CC785C] focus:ring-[#CC785C]"
                    />
                    <div>
                      <div className="text-xs font-semibold text-[#141413] flex items-center gap-1.5">
                        <User size={13} className="text-[#6C6A64]" />
                        <span>Member</span>
                      </div>
                      <p className="text-[11px] text-[#6C6A64] mt-0.5">
                        Can manage their assigned digital cards, lead captures, and access personal analytics.
                      </p>
                    </div>
                  </label>

                  <label 
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      inviteRole === 'admin'
                        ? 'border-[#CC785C] bg-[#FAF9F5]'
                        : 'border-[#E6DFD8] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="admin"
                      checked={inviteRole === 'admin'}
                      onChange={() => setInviteRole('admin')}
                      className="mt-0.5 text-[#CC785C] focus:ring-[#CC785C]"
                    />
                    <div>
                      <div className="text-xs font-semibold text-[#141413] flex items-center gap-1.5">
                        <ShieldCheck size={13} className="text-[#059669]" />
                        <span>Admin</span>
                      </div>
                      <p className="text-[11px] text-[#6C6A64] mt-0.5">
                        Can create cards for any employee, invite new members, customize themes, and export leads.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Quick Demo Invite Helpers */}
              <div className="p-3 bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block mb-1.5">
                  Quick Demo Colleague
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInviteEmail('samantha@horizonluxuryestates.com');
                      setInviteName('Samantha Vance');
                      setInviteRole('admin');
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-md bg-white border border-[#E6DFD8] text-[#141413] hover:border-[#CC785C] transition-colors cursor-pointer"
                  >
                    + Samantha Vance
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInviteEmail('julian@studioprism.design');
                      setInviteName('Julian Reed');
                      setInviteRole('member');
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-md bg-white border border-[#E6DFD8] text-[#141413] hover:border-[#CC785C] transition-colors cursor-pointer"
                  >
                    + Julian Reed
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E6DFD8] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#6C6A64] hover:text-[#141413] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Sending Invite...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
