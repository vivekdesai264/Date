import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-white px-6 py-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-lavender-mist text-deep-indigo">
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6m16 0l-2.5 5h-11L4 13m16 0h-4l-1.5 2h-5L8 13H4" />
        </svg>
      </div>
      <h3 className="text-base font-bold text-midnight-indigo">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-slate">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
