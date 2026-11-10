import React from 'react';
import { ExternalLink, Sparkles, FolderGit2, PlaySquare, Globe } from 'lucide-react';
import { CreatorDetails } from '../../../types';
import { ThemeConfig } from '../../../utils/themes';
import { safeWebUrl } from '../../../utils/presentation';
import { accentOnSurface } from '../../../utils/accent';

interface CreatorPortfolioWidgetProps {
  details?: CreatorDetails;
  theme: ThemeConfig;
}

export const CreatorPortfolioWidget: React.FC<CreatorPortfolioWidgetProps> = ({
  details,
  theme,
}) => {
  if (!details || (!details.creator_badge && !details.featured_project_title && !details.github_url)) {
    return null;
  }

  const isDark = theme.isDark;
  const accentForeground = accentOnSurface(theme.accent, isDark ? '#1d1b18' : '#ffffff', 4.8);

  return (
    <div
      className={`rounded-2xl p-4 border relative overflow-hidden transition-all ${
        isDark
          ? 'bg-[#1D1B18] border-[#33302A]'
          : 'bg-surface border-hairline'
      }`}
    >
      {details.creator_badge && (
        <div className="mb-2.5">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-semibold border shadow-xs"
            style={{
              backgroundColor: `${theme.accent}15`,
              borderColor: `${theme.accent}30`,
              color: accentForeground,
            }}
          >
            <Sparkles size={11} />
            {details.creator_badge}
          </span>
        </div>
      )}

      {/* Featured Project */}
      {details.featured_project_title && (
        <div className="mb-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-0.5">
            Featured Work
          </span>
          {safeWebUrl(details.featured_project_url) ? (
            <a
              href={safeWebUrl(details.featured_project_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between font-sans text-sm hover:underline"
            >
              <span className="truncate">{details.featured_project_title}</span>
              <ExternalLink size={12} className="text-steel flex-shrink-0 ml-1.5 group-hover:text-black dark:group-hover:text-white" />
            </a>
          ) : (
            <div className="font-sans text-sm text-ink dark:text-surface truncate">
              {details.featured_project_title}
            </div>
          )}
        </div>
      )}

      {/* Portfolio Links Grid */}
      <div className="flex items-center gap-2 pt-2 border-t border-black/5 dark:border-white/5 flex-wrap">
        {safeWebUrl(details.github_url) && (
          <a
            href={safeWebUrl(details.github_url)}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
              isDark
                ? 'bg-[#22201D] border-[#33302A] text-[#CCC8C0] hover:border-steel'
                : 'bg-white border-hairline text-[#55534E] hover:border-ink'
            }`}
          >
            <FolderGit2 size={12} />
            <span>GitHub</span>
          </a>
        )}

        {safeWebUrl(details.portfolio_url) && (
          <a
            href={safeWebUrl(details.portfolio_url)}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
              isDark
                ? 'bg-[#22201D] border-[#33302A] text-[#CCC8C0] hover:border-steel'
                : 'bg-white border-hairline text-[#55534E] hover:border-ink'
            }`}
          >
            <Globe size={12} />
            <span>Portfolio</span>
          </a>
        )}

        {safeWebUrl(details.youtube_url) && (
          <a
            href={safeWebUrl(details.youtube_url)}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
              isDark
                ? 'bg-[#22201D] border-[#33302A] text-[#CCC8C0] hover:border-steel'
                : 'bg-white border-hairline text-[#55534E] hover:border-ink'
            }`}
          >
            <PlaySquare size={12} />
            <span>Videos</span>
          </a>
        )}
      </div>
    </div>
  );
};
