export interface ToastProps {
  message: string;
  variant?: 'default' | 'highlight';
  onDismiss?: () => void;
}

export function Toast({ message, variant = 'default', onDismiss }: ToastProps) {
  const isHighlight = variant === 'highlight';
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm shadow-[0_2px_8px_rgba(4,5,21,0.08)]',
        isHighlight
          ? 'border-soft-periwinkle bg-lavender-mist text-midnight-indigo'
          : 'border-border bg-white text-ink',
      ].join(' ')}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={[
            'h-2.5 w-2.5 shrink-0 rounded-full',
            isHighlight ? 'bg-aqua' : 'bg-signature-violet',
          ].join(' ')}
          aria-hidden="true"
        />
        <span className="font-bold">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded p-1 text-slate transition-colors duration-150 hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
