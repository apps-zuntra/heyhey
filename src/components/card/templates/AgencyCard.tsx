import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';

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
  const initials = employee.full_name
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
            <span className="font-mono text-xs font-bold tracking-widest uppercase text-[#141413] dark:text-[#FAF9F5]">
              {company?.company_name}
            </span>
            <span className="text-[10px] font-mono text-[#8E8B82] uppercase">
              {company?.company_name}
            </span>
          </div>

          {/* Brand Statement (Spec §12: 32px bold statement) */}
          <div className="space-y-2">
            <h1 className="font-serif text-3xl sm:text-[32px] font-medium leading-tight text-[#141413] dark:text-[#FAF9F5]">
              {company?.default_bio || employee.bio}
            </h1>
            <p className="text-xs text-[#8E8B82] leading-relaxed">
              {employee.job_title}
            </p>
          </div>

          {/* Representative Identity Row (Spec §12: 64px avatar, name, role) */}
          <div className={`p-4 rounded-2xl border flex items-center gap-3.5 ${
            t.isDark ? 'bg-[#1D1B18] border-[#33302A]' : 'bg-[#FAF9F5] border-[#E6DFD8]'
          }`}>
            <div 
              className="w-16 h-16 rounded-xl p-0.5 border shadow-xs flex-shrink-0"
              style={{ borderColor: t.accent }}
            >
              {employee.profile_photo_url ? (
                <img
                  src={employee.profile_photo_url}
                  alt={employee.full_name}
                  className="w-full h-full rounded-lg object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-lg bg-[#EFECE6] dark:bg-[#252320] flex items-center justify-center font-serif text-lg text-[#8E8B82]">
                  {initials}
                </div>
              )}
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#8E8B82] block">
                Primary Representative
              </span>
              <h3 className="font-serif text-base font-normal text-[#141413] dark:text-[#FAF9F5]">
                {employee.full_name}
              </h3>
              <p className="text-xs text-[#8E8B82]">
                {employee.job_title}
              </p>
            </div>
          </div>

        </div>
      )}
    </CardShell>
  );
};
