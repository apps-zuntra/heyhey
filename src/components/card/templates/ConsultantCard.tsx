import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { resolveCardCompanyName } from '../../../utils/presentation';
import { ContactActionsRow } from '../widgets/ContactActionsRow';
import { CardBrandLogo } from './CardBrandLogo';
import { accentOnSurface } from '../../../utils/accent';

interface ConsultantCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const ConsultantCard: React.FC<ConsultantCardProps> = ({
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
      themeName={theme || 'emerald'}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={false}
      primaryActionLabel="Book Introduction"
      secondaryActionLabel="Ask Question"
    >
      {({ theme: t }) => (
        <div className="product-card card-base">
          <div className="p-6 sm:p-7 space-y-6">
          {/* Identity Header */}
          <div className="flex items-center gap-4">
            <div
              className="w-20 h-20 rounded-full p-1 border-2 shadow-sm flex-shrink-0"
              style={{ borderColor: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff', 3) }}
            >
              {employee.profile_photo_url ? (
                <img
                  src={employee.profile_photo_url}
                  alt={employee.full_name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-[#EFECE6] dark:bg-charcoal flex items-center justify-center font-sans text-xl text-slate dark:text-[#b4b0a5]">
                  {initials}
                </div>
              )}
            </div>
            <div>
              <h2 className="font-sans text-xl font-normal text-ink dark:text-surface leading-tight">
                {employee.full_name}
              </h2>
              <p className="text-xs font-mono uppercase tracking-wider text-slate dark:text-[#b4b0a5] mt-0.5">
                {employee.job_title}
              </p>
              <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} compact />
            </div>
          </div>

          {/* Value Proposition Heading (Spec §9: 28px heading) */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] font-mono tracking-widest uppercase text-slate dark:text-[#b4b0a5] block">
              Core Conviction
            </span>
            <h1 className="font-sans text-2xl sm:text-[28px] font-medium leading-tight text-ink dark:text-surface">
              {employee.job_title}
            </h1>
            {employee.bio && (
              <p className="text-xs text-slate dark:text-[#A8A49C] leading-relaxed">
                {employee.bio}
              </p>
            )}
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
        </div>
      )}
    </CardShell>
  );
};
