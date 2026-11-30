import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Card } from './index';

export interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-6 text-ink sm:px-6 sm:py-10 lg:px-10">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          to="/login"
          className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-signature-violet text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20s-7-4.5-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 10c0 5.5-7 10-7 10Z" />
              <circle cx="12" cy="10" r="1.5" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="text-xl font-bold tracking-tight text-midnight-indigo">
            DATE²
          </span>
        </Link>

        <Link
          to="/design-system"
          className="text-xs font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          Design System
        </Link>
      </header>

      <main className="mx-auto my-6 flex w-full max-w-5xl flex-1 items-center justify-center sm:my-10">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <aside className="hidden lg:col-span-5 lg:flex lg:flex-col">
            <Card padding="lg" className="space-y-6">
              <div>
                <Badge variant="aqua">DATE²</Badge>
                <h2 className="mt-4 text-3xl font-bold leading-tight text-midnight-indigo">
                  Meet people who truly click with you.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate">
                  A calm, modern space designed for meaningful conversations and
                  genuine connections.
                </p>
              </div>

              <div
                aria-hidden="true"
                className="space-y-3 rounded-xl border border-border bg-surface p-5"
              >
                <div className="h-3 w-full overflow-hidden rounded-full bg-white">
                  <div className="h-full w-4/5 rounded-full bg-signature-violet" />
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-white">
                  <div className="h-full w-3/5 rounded-full bg-soft-periwinkle" />
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-white">
                  <div className="h-full w-2/5 rounded-full bg-aqua" />
                </div>
              </div>
            </Card>
          </aside>

          <section
            aria-labelledby="auth-page-title"
            className="mx-auto w-full max-w-md lg:col-span-7 lg:max-w-lg"
          >
            <Card padding="lg">
              <h1
                id="auth-page-title"
                className="text-2xl font-bold tracking-tight text-midnight-indigo"
              >
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-slate">{subtitle}</p>

              <div className="mt-6">{children}</div>

              {footer && (
                <div className="mt-6 border-t border-border pt-5 text-center text-sm text-slate">
                  {footer}
                </div>
              )}
            </Card>
          </section>
        </div>
      </main>
    </div>
  );
}
