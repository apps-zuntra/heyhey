import React, { useState } from 'react';
import { CreditCard, Shield, Globe, Check } from 'lucide-react';
import Button from '../common/Button';

export const CardSettingsView: React.FC = () => {
  const [indexable, setIndexable] = useState(true);
  const [requireActiveStatus, setRequireActiveStatus] = useState(true);
  const [allowPublicQrDownload, setAllowPublicQrDownload] = useState(true);
  const [showDirectCall, setShowDirectCall] = useState(true);
  const [showWhatsApp, setShowWhatsApp] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="pb-4 border-b border-hairline">
        <span className="text-[11px] font-mono uppercase tracking-widest text-steel">
          Card Policy & Security
        </span>
        <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">
          Card Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate mt-1">
          Configure security, search engine indexing, and interaction behavior for public cards.
        </p>
      </div>

      <div className="space-y-4">
        {/* SEO & Indexing */}
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-hairline text-xs font-mono uppercase tracking-wider text-steel">
            <Globe size={14} />
            <span>Search Engine Visibility</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="max-w-md">
              <label className="text-xs font-medium text-ink block">
                Allow Search Engine Indexing
              </label>
              <p className="text-[11px] text-slate mt-0.5">
                Include meta robots tags allowing Google and other search engines to index public cards.
              </p>
            </div>
            <Button variant="ghost"
              onClick={() => setIndexable(!indexable)}
              className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                indexable ? 'bg-[#5DB872]' : 'bg-hairline'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  indexable ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </Button>
          </div>
        </div>

        {/* Security & Access */}
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-hairline text-xs font-mono uppercase tracking-wider text-steel">
            <Shield size={14} />
            <span>Access Control & RLS</span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="max-w-md">
                <label className="text-xs font-medium text-ink block">
                  Enforce Inactive Card Shield
                </label>
                <p className="text-[11px] text-slate mt-0.5">
                  Immediately hide contact info and bio when an employee card is set to Inactive.
                </p>
              </div>
              <Button variant="ghost"
                onClick={() => setRequireActiveStatus(!requireActiveStatus)}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  requireActiveStatus ? 'bg-[#5DB872]' : 'bg-hairline'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    requireActiveStatus ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </Button>
            </div>

            <div className="pt-3 border-t border-surface flex items-center justify-between">
              <div className="max-w-md">
                <label className="text-xs font-medium text-ink block">
                  Public High-Resolution QR Download
                </label>
                <p className="text-[11px] text-slate mt-0.5">
                  Allow visitors to download high-resolution PNG copies of the card's QR code.
                </p>
              </div>
              <Button variant="ghost"
                onClick={() => setAllowPublicQrDownload(!allowPublicQrDownload)}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  allowPublicQrDownload ? 'bg-[#5DB872]' : 'bg-hairline'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    allowPublicQrDownload ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </Button>
            </div>
          </div>
        </div>

        {/* Feature Toggles */}
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-hairline text-xs font-mono uppercase tracking-wider text-steel">
            <CreditCard size={14} />
            <span>Interactive Contact Channels</span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-medium text-ink block">
                  One-Tap Phone Call Action
                </label>
                <p className="text-[11px] text-slate mt-0.5">
                  Renders standard tel: protocol for instant dialing on iOS & Android.
                </p>
              </div>
              <Button variant="ghost"
                onClick={() => setShowDirectCall(!showDirectCall)}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  showDirectCall ? 'bg-[#5DB872]' : 'bg-hairline'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    showDirectCall ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </Button>
            </div>

            <div className="pt-3 border-t border-surface flex items-center justify-between">
              <div>
                <label className="text-xs font-medium text-ink block">
                  WhatsApp Direct Message Button
                </label>
                <p className="text-[11px] text-slate mt-0.5">
                  Renders WhatsApp link when mobile number is populated.
                </p>
              </div>
              <Button variant="ghost"
                onClick={() => setShowWhatsApp(!showWhatsApp)}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  showWhatsApp ? 'bg-[#5DB872]' : 'bg-hairline'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    showWhatsApp ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {saved && (
          <span className="text-xs text-[#065F46] flex items-center gap-1 font-medium">
            <Check size={14} />
            <span>Card policies saved</span>
          </span>
        )}
        <Button
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-ink text-surface hover:bg-charcoal transition-colors text-xs font-medium uppercase tracking-wider cursor-pointer"
        >
          Save Configuration
        </Button>
      </div>
    </div>
  );
};
