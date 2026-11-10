import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCOUNT_TYPES, accountModeFromHint } from '../src/utils/account';

test('marketing links preselect the right account type', () => {
  for (const hint of ['organisation', 'Organization', 'company', 'work', 'institution', 'team', 'business', 'WORK']) assert.equal(accountModeFromHint(hint), 'company', hint);
  for (const hint of ['personal', 'individual', '', undefined, null, 'anything-else']) assert.equal(accountModeFromHint(hint as string | undefined), 'individual', String(hint));
});

test('both account types have a name, summary and examples', () => {
  for (const mode of ['individual', 'company'] as const) {
    const type = ACCOUNT_TYPES[mode];
    assert.ok(type.label && type.badge && type.summary && type.examples, mode);
  }
  assert.match(ACCOUNT_TYPES.company.examples, /schools|universities|hospitals/i);
});
