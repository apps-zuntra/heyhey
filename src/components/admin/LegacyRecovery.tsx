import { useState } from 'react';
import { errorMessage } from '../../lib/errors';
import { downloadLegacyBackup, legacyRecordCount, readLegacyBackup } from '../../lib/legacy-recovery';
import Button from '../common/Button';

export function LegacyRecovery({ workspaceName }: { workspaceName?: string; onImported?: () => Promise<void> }) {
  const [backedUp, setBackedUp] = useState(false);
  let backup;
  try { backup = readLegacyBackup(localStorage); } catch (error) { return <p role="alert">{errorMessage(error)}</p>; }
  if (!legacyRecordCount(backup)) return <p className="text-sm text-slate">No older cards or event records were found in this browser. Open this page on the device and site address where the records were created.</p>;
  const captured = backup;
  return <section className="p-5 rounded-2xl border border-hairline bg-yellow-light space-y-3">
    <h2 className="text-lg">Recover records from this browser</h2>
    <p className="text-sm">Found {backup.employees.length} cards, {backup.events.length} events, {backup.registrations.length} registrations, and {backup.leads.length} leads. These records are not automatically shared across devices.</p>
    <Button variant="secondary" onClick={() => { downloadLegacyBackup(captured); setBackedUp(true); }}>Download recovery backup</Button>
    {backedUp && <p role="status" className="text-xs text-green-700">Backup downloaded. Keep this file safe for your offline records.</p>}
    {workspaceName && (
      <p className="text-xs text-slate">Direct browser-to-cloud import is retired. Content in “{workspaceName}” is created and managed directly in your cloud workspace.</p>
    )}
  </section>;
}
