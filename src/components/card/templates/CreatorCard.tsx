import { Share2, ExternalLink, FolderGit2, Globe } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { dataStore } from '../../../lib/store';
import Button from '../../common/Button';
import { resolveCardCompanyName, safeWebUrl } from '../../../utils/presentation';
import { CardBrandLogo } from './CardBrandLogo';
import { accentOnSurface } from '../../../utils/accent';

interface CreatorCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const CreatorCard: React.FC<CreatorCardProps> = ({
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

  const handleShare = async (showToast: (msg: string) => void) => {
    const cardUrl = `${window.location.origin}/card/${employee.slug}`;
    if (!isPreview) dataStore.logEvent(employee.id, 'share');
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: employee.full_name, url: cardUrl });
        showToast('Shared');
        return;
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(cardUrl);
      showToast('Link copied');
    } catch {
      showToast('Unable to copy');
    }
  };

  const projectUrl = safeWebUrl(employee.creator_details?.featured_project_url);
  const projects = employee.creator_details?.featured_project_title && projectUrl ? [{
    id: 1,
    title: employee.creator_details.featured_project_title,
    category: '',
    url: projectUrl,
    image: employee.cover_photo_url,
  }] : [];

  return (
    <CardShell
      employee={employee}
      company={company}
      themeName={theme || 'indigo'}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={false}
      primaryActionLabel="Work With Me"
      secondaryActionLabel="Save Contact"
    >
      {({ theme: t, showToast }) => (
        <div className="p-6 sm:p-7 space-y-6">
          {/* Top Avatar & Share Row */}
          <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} compact />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-16 h-16 rounded-2xl p-0.5 border shadow-md flex-shrink-0"
                style={{ borderColor: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff', 3) }}
              >
                {employee.profile_photo_url ? (
                  <img
                    src={employee.profile_photo_url}
                    alt={employee.full_name}
                    className="w-full h-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-xl bg-[#EFECE6] dark:bg-charcoal flex items-center justify-center font-sans text-lg text-steel">
                    {initials}
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-sans text-lg font-normal text-ink dark:text-surface leading-tight">
                  {employee.full_name}
                </h3>
                <p className="text-xs font-mono text-steel">
                  {employee.job_title}
                </p>
              </div>
            </div>

            <Button variant="ghost"
              type="button"
              onClick={() => handleShare(showToast)}
              className="w-9 h-9 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-center text-steel hover:text-black dark:hover:text-white transition-colors"
            >
              <Share2 size={14} />
            </Button>
          </div>

          {/* Large Introduction Hook (Spec §8) */}
          <div className="space-y-2 pt-1">
            <h1 className="font-sans text-3xl font-extrabold tracking-tight text-ink dark:text-surface leading-tight">
              {employee.creator_details?.creator_badge || employee.job_title}
            </h1>
            <p className="text-xs text-slate dark:text-[#A8A49C] leading-relaxed">
              {employee.bio}
            </p>
          </div>

          {/* Selected Work (Full-width 4:3 Project Tiles) */}
          <div className="space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-widest text-steel block">
              Selected Work & Experiments
            </span>

            {projects.filter((p) => !!safeWebUrl(p.url)).map((p) => (
              <a
                key={p.id}
                href={safeWebUrl(p.url)}
                target="_blank"
                rel="noopener noreferrer"
                className={`block rounded-2xl border overflow-hidden transition-all group ${
                  t.isDark ? 'bg-[#1D1B18] border-[#33302A]' : 'bg-white border-hairline'
                } hover:shadow-md`}
              >
                <div className="w-full aspect-[4/3] overflow-hidden bg-black/5">
                  {p.image && <img
                    src={p.image}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />}
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-sans text-sm font-semibold text-ink dark:text-surface group-hover:underline">
                      {p.title}
                    </h4>
                    <p className="text-[11px] font-mono text-steel mt-0.5">
                      {p.category}
                    </p>
                  </div>
                  <ExternalLink size={14} className="text-steel group-hover:text-black dark:group-hover:text-white flex-shrink-0" />
                </div>
              </a>
            ))}
          </div>

          {/* Direct Collaboration Links */}
          <div className="pt-2 flex items-center gap-3">
            {safeWebUrl(employee.creator_details?.github_url) && (
              <a
                href={safeWebUrl(employee.creator_details!.github_url)!}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono hover:bg-black/5 transition-colors"
              >
                <FolderGit2 size={13} />
                <span>GitHub Repos</span>
              </a>
            )}
            {safeWebUrl(employee.website_url) && (
              <a
                href={safeWebUrl(employee.website_url)!}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono hover:bg-black/5 transition-colors"
              >
                <Globe size={13} />
                <span>Full Portfolio</span>
              </a>
            )}
          </div>
        </div>
      )}
    </CardShell>
  );
};
