import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, PageLayout, type NavKey } from './index';

export interface AppShellProps {
  activeNav: NavKey;
  children: ReactNode;
}

export function AppShell({ activeNav, children }: AppShellProps) {
  const navigate = useNavigate();

  return (
    <PageLayout
      activeNav={activeNav}
      onSelectNav={(key) => navigate(`/${key}`)}
      rightSlot={
        <div className="flex items-center gap-3">
          <Link
            to="/design-system"
            className="hidden text-xs font-bold text-deep-indigo hover:underline sm:inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
          >
            Design System
          </Link>
          <Link
            to="/profile"
            aria-label="Go to Profile"
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
          >
            <Avatar alt="Maya Lin" size="sm" online />
          </Link>
        </div>
      }
    >
      {children}
    </PageLayout>
  );
}
