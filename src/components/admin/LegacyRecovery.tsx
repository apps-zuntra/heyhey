import { useState } from 'react';
import { dataStore } from '../../lib/store';
import { errorMessage } from '../../lib/errors';
import { downloadLegacyBackup, legacyRecordCount, readLegacyBackup } from '../../lib/legacy-recovery';
import Button from '../common/Button';

export function LegacyRecovery({ workspaceName, onImported }: { workspaceName?: string; onImported?: () => Promise<void> }) {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [backedUp, setBackedUp] = useState(false);
  let backup;
  try { backup = readLegacyBackup(localStorage); } catch (error) { return <p role="alert">{errorMessage(error)}</p>; }
  if (!legacyRecordCount(backup)) return <p className="text-sm text-slate">No older cards or event records were found in this browser. Open this page on the device and site address where the records were created.</p>;
  const captured = backup;
  async function importData() {
    setBusy(true); setMessage('');
    try {
      await dataStore.importLegacyData(captured);
      setMessage('Recovery completed. Cloud records were saved; the browser copy is unchanged.');
      await onImported?.();
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <section className="p-5 rounded-2xl border border-hairline bg-yellow-light space-y-3">
    <h2 className="text-lg">Recover records from this browser</h2>
    <p className="text-sm">Found {backup.employees.length} cards, {backup.events.length} events, {backup.registrations.length} registrations, and {backup.leads.length} leads. These records are not automatically shared across devices.</p>
    <Button variant="secondary" onClick={() => { downloadLegacyBackup(captured); setBackedUp(true); }}>Download recovery backup</Button>
    {workspaceName && <>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />These records belong to me and should be imported into “{workspaceName}”.</label>
      <Button disabled={!confirmed || !backedUp || busy} onClick={importData}>{busy ? 'Recovering…' : 'Import into this workspace'}</Button>
      <p className="text-xs text-slate">Download the backup first. Imports are atomic and repeatable; existing cloud records are never overwritten. Conflicting public links must be resolved before import.</p>
    </>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
