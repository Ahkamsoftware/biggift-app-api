import React, { useState } from 'react';
import { cn } from '../../lib/utils';

interface AvatarProps {
  src?: string;
  /** The person's name: used for the alt text and the initials fallback. */
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/** "Surendhar P" → "SP", "surendhar" → "S", "" → "?" */
export const getInitials = (name?: string) => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
};

/**
 * Profile photo, or the person's initials on a brand-red circle when there is
 * no photo (or the photo fails to load).
 */
const Avatar: React.FC<AvatarProps> = ({ src, alt = '', size = 'md', className }) => {
  const [failed, setFailed] = useState(false);
  const showImage = !!src && !failed;

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-base',
    lg: 'w-16 h-16 text-xl',
    xl: 'w-24 h-24 text-3xl',
  };

  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center overflow-hidden shrink-0',
        !showImage && 'bg-gradient-to-br from-brand-600 to-brand-700 text-white',
        sizeClasses[size],
        className
      )}
      aria-label={showImage ? undefined : alt}
      role={showImage ? undefined : 'img'}
    >
      {showImage ? (
        <img src={src} alt={alt} className="w-full h-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span className="font-bold tracking-wide select-none" aria-hidden="true">
          {getInitials(alt)}
        </span>
      )}
    </div>
  );
};

export default Avatar;
