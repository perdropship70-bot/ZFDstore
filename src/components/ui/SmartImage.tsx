import { useState } from 'react';
import { HardHat } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function SmartImage({ src, alt, className = '', loading = 'lazy' }: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-primary-100 via-cream to-charcoal/10 text-primary-700/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <HardHat className="h-10 w-10 text-primary-500/80" />
        <span className="mt-2 max-w-[80%] truncate text-xs font-semibold text-ink/60">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
