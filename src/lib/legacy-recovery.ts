const KEYS = {
  departments: 'zuntra_db_departments', employees: 'zuntra_db_employees', events: 'zuntra_db_event_items',
  registrations: 'zuntra_db_event_registrations', leads: 'zuntra_db_leads', card_events: 'zuntra_db_card_events',
} as const;
export interface LegacyBackup { version: 1; exported_at: string; departments: unknown[]; employees: unknown[]; events: unknown[]; registrations: unknown[]; leads: unknown[]; card_events: unknown[] }
export function readLegacyBackup(storage: Pick<Storage, 'getItem'>): LegacyBackup {
  const backup = { version: 1, exported_at: new Date().toISOString() } as LegacyBackup;
  for (const [collection, key] of Object.entries(KEYS)) {
    const raw = storage.getItem(key);
    const rows = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(rows)) throw new Error(`The saved ${collection} data cannot be read. Do not clear this browser’s site data.`);
    (backup as unknown as Record<string, unknown>)[collection] = rows;
  }
  return backup;
}
export function legacyRecordCount(backup: LegacyBackup): number {
  return Object.keys(KEYS).reduce((count, key) => count + (backup[key as keyof typeof KEYS]?.length || 0), 0);
}
export function downloadLegacyBackup(backup: LegacyBackup) {
  // Explicit allowlist: password hashes, salts, and sessions are never exported.
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = `zuntra-recovery-${new Date().toISOString().slice(0, 10)}.json`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
