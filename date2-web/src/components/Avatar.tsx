export interface AvatarProps {
  src?: string;
  alt: string;
  initials?: string;
  size?: 'sm' | 'md' | 'lg';
  online?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
};

export function Avatar({
  src,
  alt,
  initials,
  size = 'md',
  online = false,
}: AvatarProps) {
  const fallback =
    initials ??
    alt
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

  return (
    <div className="relative inline-flex shrink-0">
      {src ? (
        <img
          src={src}
          alt={alt}
          className={[
            'rounded-full border border-border object-cover',
            SIZE_CLASSES[size],
          ].join(' ')}
        />
      ) : (
        <div
          aria-label={alt}
          className={[
            'flex items-center justify-center rounded-full border border-soft-border bg-lavender-mist font-bold text-midnight-indigo',
            SIZE_CLASSES[size],
          ].join(' ')}
        >
          {fallback}
        </div>
      )}
      {online && (
        <span
          aria-label="Online"
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-aqua"
        />
      )}
    </div>
  );
}
