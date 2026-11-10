import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWorkspacePath, workspacePath } from '../src/app/navigation';

test('workspace routes preserve workspace and encoded card identifiers', () => {
  const url = workspacePath('workspace one', 'employees', '/card%2Fone/edit');
  assert.equal(url, '/app/workspace%20one/cards/card%2Fone/edit');
  assert.deepEqual(parseWorkspacePath(url), { workspaceId: 'workspace one', tab: 'employees', resourceId: 'card/one', action: 'edit' });
});
test('legacy admin destinations resolve to the matching workspace screen', () => {
  assert.equal(parseWorkspacePath('/admin').tab, 'overview');
  assert.equal(parseWorkspacePath('/admin/leads').tab, 'leads');
  assert.equal(parseWorkspacePath('/app/w/settings/brand').tab, 'company-settings');
  assert.equal(parseWorkspacePath('/app/w/settings/general').tab, 'company-settings');
});
test('invalid and unsupported routes do not resolve to working screens', () => {
  for (const route of ['/app/w/not-real', '/app/w/home/extra', '/app/w/contacts/id/edit', '/app/w/cards/id/remove', '/app/w/cards/%E0%A4%A']) {
    assert.equal(parseWorkspacePath(route).tab, 'not-found', route);
  }
});
test('event attendee deep links and card share links retain their resource', () => {
  assert.deepEqual(parseWorkspacePath('/app/w/events/e/attendees'), { workspaceId: 'w', tab: 'events', resourceId: 'e', action: 'attendees' });
  assert.equal(parseWorkspacePath('/app/w/cards/c/share').action, 'share');
});
