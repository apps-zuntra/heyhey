import React, { useState } from 'react';
import { X, Copy, Check, Mail } from 'lucide-react';
import { Employee, CompanySettings } from '../../types';
import Button from '../common/Button';

interface EmailSignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  company: CompanySettings;
}

export const EmailSignatureModal: React.FC<EmailSignatureModalProps> = ({
  isOpen,
  onClose,
  employee,
  company,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !employee) return null;

  const cardUrl = `${window.location.origin}/card/${employee.slug}`;

  const handleCopySignature = async () => {
    const signatureHtml = `
      <table cellpadding="0" cellspacing="0" border="0" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #141413; line-height: 1.4;">
        <tr>
          <td style="padding-right: 16px; vertical-align: top;">
            ${employee.profile_photo_url ? `<img src="${employee.profile_photo_url}" alt="${employee.full_name}" width="64" height="64" style="border-radius: 10px; display: block; object-fit: cover; border: 1px solid #E6DFD8;" />` : `<div style="width: 64px; height: 64px; background: #141413; color: #FAF9F5; border-radius: 10px; text-align: center; line-height: 64px; font-size: 20px; font-family: serif;">${employee.full_name.charAt(0)}</div>`}
          </td>
          <td style="border-left: 2px solid #CC785C; padding-left: 16px; vertical-align: top;">
            <div style="font-size: 15px; font-weight: 600; color: #141413; font-family: Georgia, serif;">${employee.full_name}</div>
            <div style="font-size: 12px; color: #CC785C; font-weight: 500; margin-bottom: 4px;">${employee.job_title} | ${company.company_name}</div>
            <div style="font-size: 11px; color: #6C6A64; margin-bottom: 2px;">
              ${employee.phone ? `T: <a href="tel:${employee.phone}" style="color: #6C6A64; text-decoration: none;">${employee.phone}</a> &nbsp;|&nbsp; ` : ''}
              E: <a href="mailto:${employee.email}" style="color: #6C6A64; text-decoration: none;">${employee.email}</a>
            </div>
            <div style="font-size: 11px; margin-top: 6px;">
              <a href="${cardUrl}" style="color: #141413; font-weight: 600; text-decoration: underline;">View My Digital Business Card &rarr;</a>
            </div>
          </td>
        </tr>
      </table>
    `;

    try {
      const blob = new Blob([signatureHtml], { type: 'text/html' });
      const textBlob = new Blob([`${employee.full_name} - ${employee.job_title} | ${company.company_name}\nCard: ${cardUrl}`], { type: 'text/plain' });
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': blob,
          'text/plain': textBlob,
        }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      navigator.clipboard.writeText(`${employee.full_name} | ${employee.job_title}\n${company.company_name}\nDigital Card: ${cardUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#141413]/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl w-full max-w-lg p-6 shadow-xl relative animate-fade-in">
        <Button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg text-[#8E8B82] hover:text-[#141413] hover:bg-[#FAF9F5] transition-colors"
        >
          <X size={18} />
        </Button>

        <div className="flex items-center gap-2 mb-1 text-xs font-mono uppercase tracking-wider text-[#8E8B82]">
          <Mail size={14} className="text-[#CC785C]" />
          <span>Email Signature Generator</span>
        </div>
        <h3 className="font-serif text-xl text-[#141413] mb-1">
          Signature for {employee.full_name}
        </h3>
        <p className="text-xs text-[#6C6A64] mb-5">
          Copy this formatted HTML signature into Gmail, Outlook, or Apple Mail to link your emails directly to your digital card.
        </p>

        {/* Live Visual Signature Preview */}
        <div className="bg-[#FAF9F5] border border-[#E6DFD8] p-5 rounded-xl mb-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#E6DFD8] bg-[#FFFFFF] shrink-0">
              {employee.profile_photo_url ? (
                <img
                  src={employee.profile_photo_url}
                  alt={employee.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-serif text-lg text-[#141413]">
                  {employee.full_name.charAt(0)}
                </div>
              )}
            </div>

            <div className="border-l-2 border-[#CC785C] pl-3.5 space-y-0.5">
              <div className="font-serif text-sm font-semibold text-[#141413]">
                {employee.full_name}
              </div>
              <div className="text-xs text-[#CC785C] font-medium">
                {employee.job_title} | {company.company_name}
              </div>
              <div className="text-[11px] text-[#6C6A64]">
                {employee.phone && <span>{employee.phone} • </span>}
                <span>{employee.email}</span>
              </div>
              <div className="text-[11px] pt-1">
                <span className="font-medium text-[#141413] underline">
                  View My Digital Business Card &rarr;
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5">
          <Button
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-[#6C6A64] hover:text-[#141413] bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg transition-colors cursor-pointer"
          >
            Close
          </Button>
          <Button
            onClick={handleCopySignature}
            className="px-4 py-2 text-xs font-medium uppercase tracking-wider text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
          >
            {copied ? <Check size={14} className="text-[#5DB872]" /> : <Copy size={14} />}
            <span>{copied ? 'Copied HTML Signature' : 'Copy HTML Signature'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
