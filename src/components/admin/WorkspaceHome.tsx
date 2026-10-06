import { useState } from 'react';
import {
  ArrowUpRight,
  CreditCard,
  Users,
  Eye,
  Download,
  CheckCircle2,
  Circle,
  Plus,
  CalendarDays,
} from 'lucide-react';
import type {
  Employee,
  CompanySettings,
  AnalyticsSummary,
  LeadContact,
  EventItem,
} from '../../types';
import Button from '../common/Button';
import { publicCardUrl } from '../../utils/presentation';

interface Props {
  employees: Employee[];
  company: CompanySettings;
  analytics: AnalyticsSummary;
  leads: LeadContact[];
  events: EventItem[];
  name: string;
  onChooseMode?: (mode: 'individual' | 'company') => Promise<void>;
  onNavigate: (tab: string) => void;
  onCreate: () => void;
  onEdit: (card: Employee) => void;
}

export function WorkspaceHome({
  employees,
  company,
  analytics,
  leads,
  events,
  name,
  onNavigate,
  onCreate,
  onEdit,
  onChooseMode,
}: Props) {
  const [setupError, setSetupError] = useState('');
  const [choosing, setChoosing] = useState(false);
  const solo = company.account_mode === 'individual';
  const published = employees.filter((card) => card.is_active);
  const primary = published[0] ?? employees[0];
  const isPrimaryPublished = Boolean(primary?.is_active);
  const incomplete = employees.filter(
    (card) => !(card.full_name ?? '').trim() || !(card.email ?? '').trim()
  );

  const tasks = [
    {
      title: 'Create your first card',
      description: 'Start with your name, role, and contact details.',
      done: employees.length > 0,
      action: onCreate,
    },
    {
      title: 'Make it recognizable',
      description: 'Add a photo and introduce what you do.',
      done: Boolean(primary?.profile_photo_url && primary?.bio),
      action: () => (primary ? onEdit(primary) : onCreate()),
    },
    {
      title: 'Review and publish',
      description: 'Choose public contact channels and publish when ready.',
      done: isPrimaryPublished,
      action: () => (primary ? onEdit(primary) : onCreate()),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your workspace</p>
          <h1 className="text-3xl sm:text-4xl mt-2 font-normal text-ink">
            {solo
              ? `Welcome, ${(name ?? '').split(' ')[0] || 'there'}`
              : company.company_name || 'Workspace Home'}
          </h1>
          <p className="text-slate mt-2">
            {solo
              ? 'Your professional identity and introductions in one place.'
              : 'Keep your team identities, brand defaults, and connections together.'}
          </p>
        </div>
        <Button onClick={onCreate}>
          <Plus size={16} /> Create a card
        </Button>
      </header>

      {/* Onboarding Mode Selection for New Workspaces */}
      {employees.length === 0 && onChooseMode && (
        <section className="card">
          <h2 className="text-xl">How will you use your workspace?</h2>
          <p className="text-sm text-slate mt-2">
            Choose a starting point. Your card details come next.
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            {[
              { label: 'Just me', mode: 'individual' as const, tab: 'employees' },
              { label: 'My team', mode: 'company' as const, tab: 'people' },
              { label: 'An event', mode: 'company' as const, tab: 'events' },
            ].map((option) => (
              <Button
                key={option.label}
                variant="secondary"
                disabled={choosing}
                onClick={async () => {
                  setChoosing(true);
                  setSetupError('');
                  try {
                    await onChooseMode(option.mode);
                    if (option.mode === 'individual') {
                      onCreate();
                    } else {
                      onNavigate(option.tab);
                    }
                  } catch {
                    setSetupError('Could not save your workspace preference. Please try again.');
                  } finally {
                    setChoosing(false);
                  }
                }}
              >
                {option.label} <ArrowUpRight size={15} />
              </Button>
            ))}
          </div>
          {setupError && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {setupError}
            </p>
          )}
        </section>
      )}

      {/* Hero Feature & Task Queue */}
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5">
        <section className="home-feature rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-8">
          <div>
            <p className="eyebrow">
              {primary
                ? isPrimaryPublished
                  ? 'Ready for your next introduction'
                  : 'Card draft in review'
                : 'Make a memorable first impression'}
            </p>
            <h2 className="text-3xl mt-3 font-normal text-ink">
              {primary ? primary.full_name : 'One link. Your professional world.'}
            </h2>
            <p className="mt-3 max-w-md opacity-80 leading-relaxed text-sm">
              {primary
                ? primary.job_title
                  ? `${primary.job_title} · ${
                      isPrimaryPublished
                        ? 'Published and ready to share.'
                        : 'Unpublished draft. Review and publish to share.'
                    }`
                  : isPrimaryPublished
                  ? 'Your professional identity is published and ready to share.'
                  : 'Your card is saved as an unpublished draft.'
                : 'Create a digital card that brings your contact details and work into one considered place.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {primary ? (
              isPrimaryPublished ? (
                <>
                  <a
                    className="btn btn-primary"
                    href={publicCardUrl(primary.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open public card <ArrowUpRight size={16} />
                  </a>
                  <Button variant="secondary" onClick={() => onNavigate('assets')}>
                    Share & distribute
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="primary" onClick={() => onEdit(primary)}>
                    Review & publish <ArrowUpRight size={16} />
                  </Button>
                  <Button variant="secondary" onClick={() => onNavigate('employees')}>
                    View in cards library
                  </Button>
                </>
              )
            ) : (
              <Button onClick={onCreate}>
                Create your first card <ArrowUpRight size={16} />
              </Button>
            )}
          </div>
        </section>

        {/* Task Queue */}
        <section className="card rounded-3xl">
          <h2 className="text-lg">
            {employees.length ? 'Profile checklist' : 'A good place to start'}
          </h2>
          <div className="mt-4 divide-y divide-hairline">
            {tasks.map((task) => (
              <button
                key={task.title}
                className="w-full flex items-start text-left gap-3 py-4 hover:bg-surface/50 rounded-lg px-2 transition-colors cursor-pointer"
                onClick={task.action}
              >
                {task.done ? (
                  <CheckCircle2 size={19} className="text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <Circle size={19} className="text-steel shrink-0 mt-0.5" />
                )}
                <span className="flex-1 min-w-0">
                  <strong className="block text-sm font-medium text-ink">{task.title}</strong>
                  <span className="block text-xs text-slate mt-1 leading-relaxed">
                    {task.description}
                  </span>
                </span>
                <ArrowUpRight className="ml-auto shrink-0 text-steel" size={16} />
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Metrics Grid */}
      <section aria-label="Workspace summary" className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: 'Published cards',
            value: published.length,
            icon: CreditCard,
            tab: 'employees',
            detail: `${employees.length} ${employees.length === 1 ? 'card' : 'cards'} in workspace`,
          },
          {
            label: 'Card views',
            value: analytics.totalViews,
            icon: Eye,
            tab: 'analytics',
            detail: 'Last 30 days',
          },
          {
            label: 'Contact saves',
            value: analytics.totalContactSaves,
            icon: Download,
            tab: 'analytics',
            detail: 'Last 30 days',
          },
          {
            label: 'Captured contacts',
            value: leads.length,
            icon: Users,
            tab: 'leads',
            detail: 'All captured contacts',
          },
        ].map((metric) => (
          <button
            key={metric.label}
            onClick={() => onNavigate(metric.tab)}
            className="card text-left hover:border-slate/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-slate text-xs">
              <span>{metric.label}</span>
              <metric.icon size={16} />
            </div>
            <strong className="block text-3xl font-medium mt-4 text-ink">{metric.value}</strong>
            <span className="block text-xs text-steel mt-2">{metric.detail}</span>
          </button>
        ))}
      </section>

      {/* Incomplete Profiles Alert */}
      {incomplete.length > 0 && (
        <button
          onClick={() => onNavigate('employees')}
          className="w-full text-left rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex items-center justify-between cursor-pointer hover:bg-amber-100/60 transition-colors"
        >
          <span>
            {incomplete.length} {incomplete.length === 1 ? 'card needs' : 'cards need'} a name or email. Review profile details
          </span>
          <ArrowUpRight size={16} className="text-amber-700 shrink-0 ml-2" />
        </button>
      )}

      {/* Bottom Grid: Recent Leads & Networking Shortcut */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section className="card">
          <div className="flex justify-between items-center">
            <h2 className="text-lg">Recent connections</h2>
            <Button variant="link" onClick={() => onNavigate('leads')}>
              View all
            </Button>
          </div>
          {leads.length ? (
            <div className="mt-4 divide-y divide-hairline">
              {[...leads]
                .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
                .slice(0, 4)
                .map((lead) => (
                  <div key={lead.id} className="py-4 flex items-center gap-3">
                    <div className="initial-avatar">{(lead.name ?? '?').charAt(0)}</div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{lead.name || 'New connection'}</p>
                      <p className="text-xs text-slate truncate">{lead.company || lead.email}</p>
                    </div>
                    <span className="ml-auto text-xs text-steel">
                      {new Date(lead.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <Users className="mx-auto text-steel" />
              <p className="mt-3 font-medium text-sm">Your next connection belongs here</p>
              <p className="text-xs text-slate mt-2">
                Share your card so people can exchange their details.
              </p>
            </div>
          )}
        </section>

        <section className="card">
          <div className="flex justify-between items-center">
            <h2 className="text-lg">
              {solo ? 'More ways to connect' : 'Events & networking'}
            </h2>
            <CalendarDays size={18} className="text-steel" />
          </div>
          <p className="text-sm text-slate mt-4 leading-relaxed">
            {solo
              ? 'Carry your card into every introduction with a QR code, email signature, or website widget.'
              : `${events.length} ${
                  events.length === 1 ? 'event' : 'events'
                } in this workspace. Bring registration, attendee passes, and check-in into one place.`}
          </p>
          <Button
            variant="secondary"
            className="mt-6"
            onClick={() => onNavigate(solo ? 'assets' : 'events')}
          >
            {solo ? 'Explore sharing tools' : 'Open events'} <ArrowUpRight size={16} />
          </Button>
        </section>
      </div>
    </div>
  );
}
