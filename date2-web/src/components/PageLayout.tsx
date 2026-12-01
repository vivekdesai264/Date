import type { ReactNode } from 'react';
import { BottomTabBar, Navbar, type NavKey } from './Navigation';

export interface PageLayoutProps {
  children: ReactNode;
  activeNav?: NavKey;
  onSelectNav?: (key: NavKey) => void;
  showNav?: boolean;
  rightSlot?: ReactNode;
}

export function PageLayout({
  children,
  activeNav,
  onSelectNav,
  showNav = true,
  rightSlot,
}: PageLayoutProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {showNav && (
        <Navbar activeKey={activeNav} onSelect={onSelectNav} rightSlot={rightSlot} />
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
        {children}
      </main>

      {showNav && (
        <div className="fixed inset-x-0 bottom-0 z-30 md:hidden">
          <BottomTabBar activeKey={activeNav} onSelect={onSelectNav} />
        </div>
      )}
    </div>
  );
}
