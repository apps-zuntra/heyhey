import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  CreditCard,
  Ticket,
  Code2,
  Video,
  Mail,
  ChevronDown
} from 'lucide-react';
import Button from '../../common/Button';

interface CreateMenuDropdownProps {
  onOpenBusinessCard: () => void;
  onOpenEventPass: () => void;
  onOpenWidget: () => void;
  onOpenBanner: () => void;
  onOpenSignatureBanner: () => void;
  className?: string;
}

export const CreateMenuDropdown: React.FC<CreateMenuDropdownProps> = ({
  onOpenBusinessCard,
  onOpenEventPass,
  onOpenWidget,
  onOpenBanner,
  onOpenSignatureBanner,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const items = [
    {
      label: 'Business Card',
      desc: 'Digital card for executives & networking',
      icon: CreditCard,
      iconColor: 'text-brand-blue bg-blue-50/80',
      action: () => {
        setIsOpen(false);
        onOpenBusinessCard();
      },
    },
    {
      label: 'Event Pass',
      desc: 'Shareable event profile and schedule',
      icon: Ticket,
      iconColor: 'text-emerald-600 bg-emerald-50/80',
      action: () => {
        setIsOpen(false);
        onOpenEventPass();
      },
    },
    {
      label: 'Web Widget',
      desc: 'Embeddable floating or inline website widget',
      icon: Code2,
      iconColor: 'text-indigo-600 bg-indigo-50/80',
      action: () => {
        setIsOpen(false);
        onOpenWidget();
      },
    },
    {
      label: 'Meeting & Social Banner',
      desc: '1920x1080 Zoom background & header banner',
      icon: Video,
      iconColor: 'text-amber-600 bg-amber-50/80',
      action: () => {
        setIsOpen(false);
        onOpenBanner();
      },
    },
    {
      label: 'Email Signature Banner',
      desc: 'Rich HTML signature with promo strip for Gmail/Outlook',
      icon: Mail,
      iconColor: 'text-rose-600 bg-rose-50/80',
      action: () => {
        setIsOpen(false);
        onOpenSignatureBanner();
      },
    },
  ];

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <Button
        variant="primary"
        type="button"
        aria-expanded={isOpen}
        aria-label="Create new asset"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium uppercase tracking-wide cursor-pointer shadow-xs"
      >
        <Plus size={15} />
        <span>Create New</span>
        <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-76 max-w-[calc(100vw-2rem)] sm:w-80 rounded-2xl bg-white border border-hairline shadow-2xl z-50 p-2 animate-scale-up">
          <div className="px-3 py-2 border-b border-hairline">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate font-medium">
              Create New Asset / Identity
            </span>
          </div>

          <div className="space-y-1 mt-1">
            {items.map((it) => {
              const Icon = it.icon;
              return (
                <button
                  key={it.label}
                  type="button"
                  onClick={it.action}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-surface text-left transition-colors cursor-pointer group"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${it.iconColor}`}>
                    <Icon size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-ink group-hover:text-brand-blue transition-colors">
                      {it.label}
                    </div>
                    <div className="text-[11px] text-slate mt-0.5 leading-snug">
                      {it.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateMenuDropdown;
