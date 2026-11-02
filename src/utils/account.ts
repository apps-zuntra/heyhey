/** The two kinds of account. The stored value stays 'individual' | 'company' so existing workspaces keep working. */
export type AccountMode = 'individual' | 'company';

export const ACCOUNT_TYPES: Record<AccountMode, { label: string; badge: string; summary: string; examples: string }> = {
  individual: {
    label: 'Individual',
    badge: 'Individual account',
    summary: 'Your own digital card, contacts and QR sharing. Simple and quick to set up.',
    examples: 'Freelancers, consultants, professionals',
  },
  company: {
    label: 'Organisation',
    badge: 'Organisation account',
    summary: 'Cards for a team or organisation, with shared branding, departments, roles and access control.',
    examples: 'Companies, schools, universities, hospitals, NGOs',
  },
};

/** Reads the `?type=` hint used by marketing links: organisation/company/work/institution or individual/personal. */
export function accountModeFromHint(value?: string | null): AccountMode {
  const v = (value ?? '').toLowerCase();
  return ['organisation', 'organization', 'company', 'work', 'institution', 'team', 'business'].includes(v) ? 'company' : 'individual';
}
