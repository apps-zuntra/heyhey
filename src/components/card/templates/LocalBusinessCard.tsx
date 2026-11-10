import { MapPin, Phone, Navigation } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { resolveCardCompanyName } from '../../../utils/presentation';
import { CardBrandLogo } from './CardBrandLogo';

interface LocalBusinessCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const LocalBusinessCard: React.FC<LocalBusinessCardProps> = ({
  employee,
  company,
  theme,
  qrDataUrl,
  isPreview = false,
}) => {
  const address = employee.location || '';
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <CardShell
      employee={employee}
      company={company}
      themeName={theme || 'sunset'}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={false}
      primaryActionLabel="Book Appointment"
      secondaryActionLabel="Get Directions"
    >
      {() => (
        <div className="product-card card-base">
          <div>
          {/* Storefront 16:9 Cover Image */}
          <div className="w-full aspect-[16/9] relative overflow-hidden bg-black/10">
            {employee.cover_photo_url && <img
              src={employee.cover_photo_url}
              alt="Storefront"
              className="w-full h-full object-cover"
            />}
          </div>

          <div className="p-6 sm:p-7 space-y-6">
            {/* Identity & Category */}
            <div>
              {company?.logo_url?.trim() && <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} className="mb-3" />}
              <span className="text-[10px] font-mono tracking-widest uppercase text-slate dark:text-[#b4b0a5] block mb-1">
                {employee.job_title}
              </span>
              <h1 className="font-sans text-3xl font-medium text-ink dark:text-surface leading-tight">
                {resolveCardCompanyName(employee, company) || employee.full_name}
              </h1>
              <p className="text-xs text-slate dark:text-[#b4b0a5] mt-1">
                Hosted by {employee.full_name} ({employee.job_title})
              </p>
            </div>

            {/* Quick Location & Direct Action Buttons */}
            <div className="space-y-3">
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 text-xs text-slate dark:text-[#b4b0a5] hover:text-black dark:hover:text-white transition-colors"
              >
                <MapPin size={15} className="text-brand-blue flex-shrink-0 mt-0.5" />
                <span className="leading-snug">{address}</span>
              </a>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`tel:${employee.phone}`}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono text-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <Phone size={13} />
                  <span>Call Store</span>
                </a>
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono text-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <Navigation size={13} />
                  <span>Directions</span>
                </a>
              </div>
            </div>

            {/* Bio & Philosophy */}
            {employee.bio && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate dark:text-[#b4b0a5] block">
                  About Our Space
                </span>
                <p className="text-xs text-slate dark:text-[#A8A49C] leading-relaxed">
                  {employee.bio}
                </p>
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </CardShell>
  );
};
