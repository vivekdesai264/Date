import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'white' | 'surface';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  variant = 'white',
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  const bgClass = variant === 'surface' ? 'bg-surface' : 'bg-white';
  return (
    <div
      className={[
        'rounded-xl border border-border shadow-[0_2px_8px_rgba(4,5,21,0.06)]',
        bgClass,
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
