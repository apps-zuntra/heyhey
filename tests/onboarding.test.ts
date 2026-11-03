import test from 'node:test';
import assert from 'node:assert/strict';
import { onboardingProgress, onboardingSteps, type OnboardingInput } from '../src/utils/onboarding';

const fresh: OnboardingInput = { solo: false, hasBrand: false, cardCount: 0, publishedCount: 0, shared: false, teamCount: 0, canInvite: true, leadCount: 0 };
const ids = (input: OnboardingInput) => onboardingSteps(input).map((step) => step.id);

test('business admins get brand, card, share, team and contact in that order', () => {
  assert.deepEqual(ids(fresh), ['brand', 'card', 'share', 'team', 'contact']);
});
test('individual accounts and non-admin members do not see the invite step', () => {
  assert.deepEqual(ids({ ...fresh, solo: true }), ['brand', 'card', 'share', 'contact']);
  assert.deepEqual(ids({ ...fresh, canInvite: false }), ['brand', 'card', 'share', 'contact']);
});
test('each step completes from the matching fact only', () => {
  const done = (input: OnboardingInput, id: string) => onboardingSteps(input).find((step) => step.id === id)!.done;
  assert.equal(done({ ...fresh, hasBrand: true }, 'brand'), true);
  assert.equal(done({ ...fresh, cardCount: 1 }, 'card'), true);
  assert.equal(done({ ...fresh, teamCount: 2 }, 'team'), true);
  assert.equal(done({ ...fresh, leadCount: 3 }, 'contact'), true);
  assert.equal(done(fresh, 'brand') || done(fresh, 'card') || done(fresh, 'team') || done(fresh, 'contact'), false);
});
test('sharing needs a card: a stale shared flag on an empty workspace does not count', () => {
  const share = (input: OnboardingInput) => onboardingSteps(input).find((step) => step.id === 'share')!;
  assert.equal(share({ ...fresh, shared: true, cardCount: 0 }).done, false);
  assert.equal(share({ ...fresh, shared: true, cardCount: 1, publishedCount: 1 }).done, true);
});
test('progress counts, finds the next step and detects completion', () => {
  const start = onboardingProgress(onboardingSteps(fresh));
  assert.deepEqual({ done: start.done, total: start.total, percent: start.percent, complete: start.complete, next: start.next?.id }, { done: 0, total: 5, percent: 0, complete: false, next: 'brand' });
  const half = onboardingProgress(onboardingSteps({ ...fresh, hasBrand: true, cardCount: 1 }));
  assert.equal(half.percent, 40); assert.equal(half.next?.id, 'share');
  const all = onboardingProgress(onboardingSteps({ solo: false, hasBrand: true, cardCount: 1, publishedCount: 1, shared: true, teamCount: 1, canInvite: true, leadCount: 1 }));
  assert.equal(all.complete, true); assert.equal(all.next, undefined);
});
