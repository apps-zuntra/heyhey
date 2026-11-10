import { ArrowUpRight, CheckCircle2, Circle } from 'lucide-react';
import type { OnboardingStep, OnboardingStepId } from '../../utils/onboarding';
import { onboardingProgress } from '../../utils/onboarding';

interface Props {
  steps: OnboardingStep[];
  solo: boolean;
  onStep: (id: OnboardingStepId) => void;
  onHide: () => void;
}

/** Setup checklist for Home. Shows progress, points at the next step, and can be hidden once the person is happy. */
export function OnboardingChecklist({ steps, solo, onStep, onHide }: Props) {
  const progress = onboardingProgress(steps);
  return (
    <section className="card rounded-3xl" aria-labelledby="onboarding-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="onboarding-title" className="text-lg">
            {progress.complete ? "You're all set" : solo ? 'Get your card out there' : 'Set up your organisation'}
          </h2>
          <p className="text-xs text-slate mt-1">
            {progress.complete ? 'Everything on the list is done. Hide this whenever you like.' : `${progress.done} of ${progress.total} done`}
          </p>
        </div>
        <button type="button" onClick={onHide} className="text-xs text-slate underline shrink-0 hover:text-ink">
          Hide
        </button>
      </div>
      <div
        role="progressbar"
        aria-label="Setup progress"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
        className="mt-3 h-1.5 rounded-full bg-surface overflow-hidden"
      >
        <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${progress.percent}%` }} />
      </div>
      <ol className="mt-3 divide-y divide-hairline">
        {steps.map((step) => {
          const isNext = progress.next?.id === step.id;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onStep(step.id)}
                aria-label={`${step.title}${step.done ? ', done' : ''}`}
                className={`w-full flex items-start text-left gap-3 py-3.5 px-2 rounded-lg transition-colors cursor-pointer hover:bg-surface/60 ${isNext ? 'bg-surface/50' : ''}`}
              >
                {step.done ? <CheckCircle2 size={19} className="text-emerald-700 shrink-0 mt-0.5" /> : <Circle size={19} className={`shrink-0 mt-0.5 ${isNext ? 'text-ink' : 'text-steel'}`} />}
                <span className="flex-1 min-w-0">
                  <strong className={`block text-sm font-medium ${step.done ? 'text-slate line-through decoration-slate/40' : 'text-ink'}`}>{step.title}</strong>
                  {!step.done && <span className="block text-xs text-slate mt-1 leading-relaxed">{step.description}</span>}
                  {isNext && <span className="inline-block mt-2 text-[11px] font-medium text-ink underline underline-offset-2">{step.cta}</span>}
                </span>
                <ArrowUpRight className="ml-auto shrink-0 text-steel" size={16} />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
