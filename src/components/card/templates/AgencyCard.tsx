import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { resolveCardCompanyName } from '../../../utils/presentation';
import { ContactActionsRow } from '../widgets/ContactActionsRow';
import { CardBrandLogo } from './CardBrandLogo';
import { accentOnSurface } from '../../../utils/accent';

interface AgencyCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const AgencyCard: React.FC<AgencyCardProps> = ({
  employee,
  company,
  theme,
  qrDataUrl,
  isPreview = false,
}) => {
  const initials = (employee.full_name ?? '')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <CardShell
      employee={employee}
      company={company}
      themeName={theme || 'frost'}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={false}
      primaryActionLabel="Start a Conversation"
      secondaryActionLabel="Save Contact"
    >
      {({ theme: t }) => (
        <div className="p-6 sm:p-7 space-y-6">
          {/* Agency Wordmark */}
          <div className="flex items-center justify-between pb-3 border-b border-black/5 dark:border-white/5">
            <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} />
          </div>

          {/* Brand Statement (Spec §12: 32px bold statement) */}
          <div className="space-y-2">
            <h1 className="font-sans text-3xl sm:text-[32px] font-medium leading-tight text-ink dark:text-surface">
              {company?.default_bio || employee.bio}
            </h1>
            <p className="text-xs text-steel leading-relaxed">
              {employee.job_title}
            </p>
          </div>

          {/* Representative Identity Row (Spec §12: 64px avatar, name, role) */}
          <div className={`p-4 rounded-2xl border flex items-center gap-3.5 ${
            t.isDark ? 'bg-[#1D1B18] border-[#33302A]' : 'bg-surface border-hairline'
          }`}>
            <div
              className="w-16 h-16 rounded-xl p-0.5 border shadow-xs flex-shrink-0"
              style={{ borderColor: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff', 3) }}
            >
              {employee.profile_photo_url ? (
                <img
                  src={employee.profile_photo_url}
                  alt={employee.full_name}
                  className="w-full h-full rounded-lg object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-lg bg-[#EFECE6] dark:bg-charcoal flex items-center justify-center font-sans text-lg text-steel">
                  {initials}
                </div>
              )}
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-steel block">
                Primary Representative
              </span>
              <h3 className="font-sans text-base font-normal text-ink dark:text-surface">
                {employee.full_name}
              </h3>
              <p className="text-xs text-steel">
                {employee.job_title}
              </p>
            </div>
          </div>

          {/* Contact & Professional Channels */}
          <div className="pt-2">
            <ContactActionsRow
              employee={employee}
              company={company}
              theme={t}
              variant="rows"
              isPreview={isPreview}
            />
          </div>

        </div>
      )}
    </CardShell>
  );
};
