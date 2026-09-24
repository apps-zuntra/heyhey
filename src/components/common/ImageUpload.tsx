import React, { useState, useRef } from 'react';
import { UploadCloud, X, RefreshCw, Link as LinkIcon, AlertCircle } from 'lucide-react';
import { processImageFile, processLogoFile } from '../../utils/image';
import Button from './Button';

interface ImageUploadProps {
  value: string;
  onChange: (dataUrl: string) => void;
  label?: string;
  description?: string;
  shape?: 'circle' | 'square' | 'wide';
  placeholderText?: string;
  isLogo?: boolean;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  value,
  onChange,
  label = 'Profile Photo',
  description = 'Upload a square professional headshot (JPG, PNG, or WebP).',
  shape = 'circle',
  placeholderText = 'Upload headshot',
  isLogo = false,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image file must be under 10MB.');
      return;
    }

    setProcessing(true);
    try {
      const processed = isLogo
        ? await processLogoFile(file, 160, 600, 0.92)
        : await processImageFile(file, 500, 0.88);
      onChange(processed);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to process image';
      setError(msg);
    } finally {
      setProcessing(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleApplyUrl = () => {
    if (manualUrl.trim()) {
      onChange(manualUrl.trim());
      setManualUrl('');
      setShowUrlInput(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-[#3D3D3A]">
          {label}
        </label>
        <Button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-[11px] font-mono text-[#CC785C] hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <LinkIcon size={11} />
          <span>{showUrlInput ? 'Hide URL input' : 'Or paste URL'}</span>
        </Button>
      </div>

      {showUrlInput && (
        <div className="flex items-center gap-2 p-2.5 bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl transition-all">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://example.com/photo.jpg"
            className="flex-1 h-9 px-3 text-xs bg-[#FFFFFF] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
          />
          <Button
            type="button"
            onClick={handleApplyUrl}
            className="px-3 h-9 bg-[#141413] text-[#FAF9F5] rounded-lg text-xs font-medium hover:bg-[#252320] transition-colors cursor-pointer"
          >
            Apply
          </Button>
        </div>
      )}

      {/* Hidden native file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
          }
        }}
      />

      {/* Upload Zone / Active Preview */}
      {value ? (
        <div className="flex items-center gap-4 p-3.5 bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs">
          <div
            className={`overflow-hidden bg-[#FAF9F5] border border-[#E6DFD8] shrink-0 flex items-center justify-center relative group ${
              shape === 'circle'
                ? 'w-16 h-16 rounded-full'
                : shape === 'wide'
                ? 'w-28 h-14 rounded-lg p-1.5'
                : 'w-16 h-16 rounded-xl'
            }`}
          >
            <img
              src={value}
              alt="Uploaded Preview"
              className={`w-full h-full ${shape === 'wide' ? 'object-contain' : 'object-cover'}`}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#141413] truncate">
                {isLogo ? 'Company Logo' : 'Photo Attached'}
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-[#EAF5EC] text-[#2E7D32]">
                Active
              </span>
            </div>
            <p className="text-[11px] text-[#8E8B82] truncate mt-0.5">
              Ready for high-resolution card display
            </p>

            <div className="flex items-center gap-2 mt-2">
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={processing}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#141413] bg-[#FAF9F5] border border-[#E6DFD8] hover:border-[#141413] rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw size={11} className={processing ? 'animate-spin' : ''} />
                <span>Change</span>
              </Button>
              <Button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
              >
                <X size={11} />
                <span>Remove</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? 'border-[#CC785C] bg-[#FAF3ED]'
              : 'border-[#E6DFD8] hover:border-[#CC785C] hover:bg-[#FFFFFF] bg-[#FAF9F5]/60'
          }`}
        >
          {processing ? (
            <div className="py-2 flex flex-col items-center gap-2">
              <div className="w-6 h-6 border-2 border-[#CC785C] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-medium text-[#6C6A64]">
                Optimizing image...
              </span>
            </div>
          ) : (
            <>
              <div className="w-10 h-10 rounded-full bg-[#FAF9F5] border border-[#E6DFD8] flex items-center justify-center text-[#CC785C] shadow-2xs">
                <UploadCloud size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#141413]">
                  {placeholderText}
                </p>
                <p className="text-[11px] text-[#8E8B82] mt-0.5">
                  Click to browse from your computer or drag and drop
                </p>
              </div>
              <span className="text-[10px] font-mono text-[#A39E93] bg-[#FFFFFF] border border-[#E6DFD8] px-2 py-0.5 rounded-full">
                JPG, PNG, WebP up to 10MB
              </span>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-[#DC2626] pt-1">
          <AlertCircle size={13} />
          <span>{error}</span>
        </div>
      )}

      {description && !error && (
        <p className="text-[11px] text-[#8E8B82]">{description}</p>
      )}
    </div>
  );
};
