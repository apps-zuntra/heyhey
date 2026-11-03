export type OnboardingStepId = 'brand' | 'card' | 'share' | 'team' | 'contact';

export interface OnboardingInput {
  /** Individual account (no team). */
  solo: boolean;
  /** Logo or colour chosen (business), or photo, logo or accent colour (individual). */
  hasBrand: boolean;
  cardCount: number;
  publishedCount: number;
  /** The share screen was opened, or the card has already been viewed or scanned. */
  shared: boolean;
  /** Other people who have been invited to, or joined, the workspace. */
  teamCount: number;
  /** Only owners and admins can invite, so other roles do not see that step. */
  canInvite: boolean;
  leadCount: number;
}

export interface OnboardingStep {
  id: OnboardingStepId;
  title: string;
  description: string;
  done: boolean;
  cta: string;
}

/** The setup steps for this account type, in the order a new person should do them. */
export function onboardingSteps(input: OnboardingInput): OnboardingStep[] {
  const { solo } = input;
  const steps: OnboardingStep[] = [
    {
      id: 'brand',
      title: solo ? 'Make it yours' : 'Set up your brand',
      description: solo ? 'Add your photo, a logo or an accent colour so your card looks like you.' : 'Add your logo and colours so every card looks like it belongs to your company.',
      done: input.hasBrand,
      cta: solo ? 'Personalise' : 'Open brand settings',
    },
    {
      id: 'card',
      title: solo ? 'Create your card' : 'Create the first card',
      description: solo ? 'Start with your name, role and the ways people can reach you.' : 'Start with one card, then use it as the pattern for everyone else.',
      done: input.cardCount > 0,
      cta: 'Create a card',
    },
    {
      id: 'share',
      title: 'Share it',
      description: input.publishedCount > 0 ? 'Send the link, show the QR code, or add it to your wallet or email signature.' : 'Publish the card first, then send the link or show the QR code.',
      done: input.shared && input.cardCount > 0,
      cta: input.cardCount > 0 ? 'Open sharing' : 'Create a card first',
    },
  ];
  if (!solo && input.canInvite) {
    steps.push({
      id: 'team',
      title: 'Invite your team',
      description: 'Add colleagues so each person gets their own card under your brand.',
      done: input.teamCount > 0,
      cta: 'Invite people',
    });
  }
  steps.push({
    id: 'contact',
    title: 'Get your first contact',
    description: 'When someone shares their details back, they land in Contacts, ready to follow up.',
    done: input.leadCount > 0,
    cta: input.leadCount > 0 ? 'Open contacts' : 'Share to get one',
  });
  return steps;
}

export function onboardingProgress(steps: OnboardingStep[]) {
  const done = steps.filter((step) => step.done).length;
  return { done, total: steps.length, percent: steps.length ? Math.round((done / steps.length) * 100) : 0, complete: steps.length > 0 && done === steps.length, next: steps.find((step) => !step.done) };
}

export const onboardingHiddenKey = (workspaceId: string) => `heyheyy.onboarding.hidden.${workspaceId}`;
export const sharedKey = (workspaceId: string) => `heyheyy.onboarding.shared.${workspaceId}`;
