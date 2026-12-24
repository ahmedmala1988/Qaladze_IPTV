import { useState } from 'react';
import { Tv } from 'lucide-react';

interface ChannelAvatarProps {
  name: string;
  logo?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ChannelAvatar({ name, logo, size = 'md' }: ChannelAvatarProps) {
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
  }[size];

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();

  if (logo && !hasError) {
    return (
      <div
        className={`${sizeClasses} shrink-0 rounded-xl bg-[#071844]/90 border border-blue-300/20 flex items-center justify-center overflow-hidden p-1`}
      >
        <img
          src={logo}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setHasError(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} shrink-0 rounded-xl bg-gradient-to-br from-[#0e2a70] to-[#07163f] border border-blue-300/20 flex items-center justify-center text-blue-100 font-display font-bold select-none`}
      aria-hidden="true"
    >
      {initials || <Tv className="w-4 h-4 text-blue-300" />}
    </div>
  );
}
