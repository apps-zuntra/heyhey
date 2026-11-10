import { useState } from 'react';

/**
 * SafeAvatar — renders a profile image with automatic fallback to initials/children
 * when the URL is missing, empty, or the image fails to load (broken Storage URL, 404, etc.)
 */
interface SafeAvatarProps {
  src?: string | null;
  alt?: string;
  className?: string;
  fallback: React.ReactNode;
}

export function SafeAvatar({ src, alt = '', className, fallback }: SafeAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
