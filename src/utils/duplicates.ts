import type { LeadContact } from '../types';

const normEmail = (email?: string) => (email || '').trim().toLowerCase();
const normPhone = (phone?: string) => {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length >= 7 ? digits.slice(-9) : '';
};

/**
 * Groups of live contacts that look like the same person: same email, or same phone number.
 * Returns a map from contact id to the other contacts it matches, so the list can flag them.
 */
export function findDuplicateContacts(leads: Pick<LeadContact, 'id' | 'email' | 'phone' | 'deleted_at'>[]): Map<string, string[]> {
  const live = leads.filter((lead) => !lead.deleted_at);
  const byKey = new Map<string, string[]>();
  for (const lead of live) {
    for (const key of [normEmail(lead.email) && `e:${normEmail(lead.email)}`, normPhone(lead.phone) && `p:${normPhone(lead.phone)}`]) {
      if (!key) continue;
      byKey.set(key, [...(byKey.get(key) || []), lead.id]);
    }
  }
  const result = new Map<string, string[]>();
  for (const ids of byKey.values()) {
    if (ids.length < 2) continue;
    for (const id of ids) {
      const others = ids.filter((other) => other !== id);
      result.set(id, [...new Set([...(result.get(id) || []), ...others])]);
    }
  }
  return result;
}
