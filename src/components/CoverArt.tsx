import { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface CoverArtProps {
  src?: string;
  alt: string;
  cropBorder?: boolean;
  className?: string;
  iconSize?: number;
}

export function CoverArt({
  src,
  alt,
  cropBorder = false,
  className = 'w-full h-full',
  iconSize = 32,
}: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#23232a] via-[#18181d] to-[#111115] flex items-center justify-center select-none ${className}`}
        aria-label={alt}
      >
        <div
          className="absolute inset-3 rounded-full border border-white/[0.05] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-7 rounded-full border border-white/[0.04] pointer-events-none"
          aria-hidden="true"
        />
        <Disc3
          size={iconSize}
          className="text-[#8e8b82]/60 relative z-10"
          strokeWidth={1.5}
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#18181d] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${cropBorder ? 'scale-[1.12]' : ''}`}
      />
    </div>
  );
}
