import React from 'react';
import { ExternalLink, Sparkles, FolderGit2, PlaySquare, Globe } from 'lucide-react';
import { CreatorDetails } from '../../../types';
import { ThemeConfig } from '../../../utils/themes';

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

  return (
    <div 
      className={`rounded-2xl p-4 border relative overflow-hidden transition-all ${
        isDark 
          ? 'bg-[#1D1B18] border-[#33302A]' 
          : 'bg-[#FAF9F5] border-[#E6DFD8]'
      }`}
    >
      {details.creator_badge && (
        <div className="mb-2.5">
          <span 
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-semibold border shadow-xs"
            style={{
              backgroundColor: `${theme.accent}15`,
              borderColor: `${theme.accent}30`,
              color: theme.accent,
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
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block mb-0.5">
            Featured Work
          </span>
          <a
            href={details.featured_project_url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between font-serif text-sm hover:underline"
          >
            <span className="truncate">{details.featured_project_title}</span>
            <ExternalLink size={12} className="text-[#8E8B82] flex-shrink-0 ml-1.5 group-hover:text-black dark:group-hover:text-white" />
          </a>
        </div>
      )}

      {/* Portfolio Links Grid */}
      <div className="flex items-center gap-2 pt-2 border-t border-black/5 dark:border-white/5 flex-wrap">
        {details.github_url && (
          <a
            href={details.github_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
              isDark 
                ? 'bg-[#22201D] border-[#33302A] text-[#CCC8C0] hover:border-[#8E8B82]' 
                : 'bg-white border-[#E6DFD8] text-[#55534E] hover:border-[#141413]'
            }`}
          >
            <FolderGit2 size={12} />
            <span>GitHub</span>
          </a>
        )}

        {details.portfolio_url && (
          <a
            href={details.portfolio_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
              isDark 
                ? 'bg-[#22201D] border-[#33302A] text-[#CCC8C0] hover:border-[#8E8B82]' 
                : 'bg-white border-[#E6DFD8] text-[#55534E] hover:border-[#141413]'
            }`}
          >
            <Globe size={12} />
            <span>Portfolio</span>
          </a>
        )}

        {details.youtube_url && (
          <a
            href={details.youtube_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
              isDark 
                ? 'bg-[#22201D] border-[#33302A] text-[#CCC8C0] hover:border-[#8E8B82]' 
                : 'bg-white border-[#E6DFD8] text-[#55534E] hover:border-[#141413]'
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
