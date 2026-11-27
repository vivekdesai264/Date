import type { ReactNode } from 'react';

export interface BadgeProps {
  variant?: 'default' | 'aqua' | 'orchid';
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<BadgeProps['variant']>, string> = {
  default: 'bg-pale-lavender text-deep-indigo',
  aqua: 'bg-aqua text-ink',
  orchid: 'bg-orchid text-ink',
};

export function Badge({
  variant = 'default',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-bold',
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  );
}
