/** The two kinds of account. The stored value stays 'individual' | 'company' so existing workspaces keep working. */
export type AccountMode = 'individual' | 'company';

export const ACCOUNT_TYPES: Record<AccountMode, { label: string; badge: string; summary: string; examples: string }> = {
  individual: {
    label: 'Personal',
    badge: 'Personal account',
    summary: 'Your own digital card, contacts and QR sharing. Simple and quick to set up.',
    examples: 'Freelancers, consultants, professionals',
  },
  company: {
    label: 'Work',
    badge: 'Work account',
    summary: 'Cards for a team or organisation, with shared branding, departments, roles and access control.',
    examples: 'Companies, schools, universities, hospitals, NGOs',
  },
};

/** Reads the `?type=` hint used by marketing links: work/company/institution or personal/individual. */
export function accountModeFromHint(value?: string | null): AccountMode {
  const v = (value ?? '').toLowerCase();
  return ['work', 'company', 'institution', 'team', 'business'].includes(v) ? 'company' : 'individual';
}
