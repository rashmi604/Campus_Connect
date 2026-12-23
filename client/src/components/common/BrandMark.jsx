import { useId } from 'react';
import { cn } from '../../utils/cn';

export function BrandMark({
  showText = true,
  inverted = false,
  size = 'md',
  className = '',
}) {
  const gradientId = useId();
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-8 w-8',
    lg: 'h-10 w-10',
  };

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={cn(iconSizes[size] || iconSizes.md, 'shrink-0')}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={inverted ? '#6366f1' : '#312e81'} />
            <stop offset="55%" stopColor={inverted ? '#4f46e5' : '#4f46e5'} />
            <stop offset="100%" stopColor={inverted ? '#a78bfa' : '#7c3aed'} />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10" fill={`url(#${gradientId})`} />
        <circle cx="12.5" cy="18" r="2.75" fill="#ffffff" />
        <circle cx="23" cy="11.75" r="2.75" fill="#ddd6fe" />
        <circle cx="23" cy="24.25" r="2.75" fill="#ffffff" />
        <path
          d="M14.9 16.6L20.6 13.15M14.9 19.4L20.6 22.85M23 14.5V21.5"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.92"
        />
      </svg>

      {showText && (
        <span
          className={cn(
            'font-[var(--font-display)] text-[1.06rem] font-bold tracking-[-0.025em]',
            inverted ? 'text-white' : 'text-navy-900',
          )}
        >
          Campus<span className={inverted ? 'text-indigo-300' : 'text-brand-600'}>Connect</span>
        </span>
      )}
    </span>
  );
}
