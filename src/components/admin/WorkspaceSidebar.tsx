import React from 'react';
import { LogOut } from 'lucide-react';
import Button from '../common/Button';
import { workspacePath } from '../../app/navigation';
import type { Organization, UserProfile } from '../../types';
import { ACCOUNT_TYPES } from '../../utils/account';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  badge?: number;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

interface WorkspaceSidebarProps {
  open: boolean;
  organizations: Organization[];
  currentOrg: Organization;
  currentUser: UserProfile;
  isSoloMode: boolean;
  groups: NavGroup[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onSwitchWorkspace: (id: string) => void;
  onCreateWorkspace: () => void;
  onSignOut: () => void;
}

const isPlainLeftClick = (e: React.MouseEvent) =>
  !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;

/** Workspace navigation shell: brand, workspace switcher, grouped links and account summary. */
export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  open, organizations, currentOrg, currentUser, isSoloMode, groups, activeTab,
  onSelectTab, onSwitchWorkspace, onCreateWorkspace, onSignOut,
}) => (
  <aside
    id="workspace-sidebar"
    className={`${open ? 'flex' : 'hidden'} md:flex workspace-sidebar product-sidebar`}
  >
    <a href="/" aria-label="HeyHeyy home" className="px-3 py-2">
      <img src="/assets/0ae4f.svg" alt="HeyHeyy" className="h-8 w-auto" />
    </a>

    <div className="workspace-picker">
      <label htmlFor="workspace-picker" className="eyebrow">Workspace</label>
      <select
        id="workspace-picker"
        value={currentOrg.id}
        onChange={(e) => onSwitchWorkspace(e.target.value)}
      >
        {organizations.map((org) => (
          <option key={org.id} value={org.id}>{org.name}</option>
        ))}
      </select>
      <p className="text-xs text-slate mt-2">
        {isSoloMode ? ACCOUNT_TYPES.individual.badge : ACCOUNT_TYPES.company.badge} ·{' '}
        {currentOrg.owner_id === currentUser.id ? 'Owner' : 'Member'}
      </p>
      <button className="text-xs text-brand-blue mt-3" onClick={onCreateWorkspace}>
        + Create workspace
      </button>
    </div>

    <nav aria-label="Workspace navigation" className="workspace-nav space-y-5 flex-1">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="eyebrow px-3 mb-2">{group.title}</p>
          {group.items.map((item) => (
            <a
              key={item.id}
              href={workspacePath(currentOrg.id, item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className={`workspace-link ${activeTab === item.id ? 'is-active' : ''}`}
              onClick={(e) => {
                if (isPlainLeftClick(e)) { e.preventDefault(); onSelectTab(item.id); }
              }}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </a>
          ))}
        </div>
      ))}
    </nav>

    <div className="account-summary">
      <div className="initial-avatar">
        {(currentUser.full_name ?? currentUser.email ?? '?').charAt(0)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{currentUser.full_name || 'Your account'}</p>
        <a href="/account/security" className="truncate block text-xs text-slate hover:underline">
          Account &amp; security
        </a>
      </div>
      <Button variant="icon" aria-label="Sign out" onClick={onSignOut}>
        <LogOut size={17} />
      </Button>
    </div>
  </aside>
);

