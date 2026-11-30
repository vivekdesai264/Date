import type { ReactNode } from 'react';

export type NavKey = 'matches' | 'chat' | 'games' | 'profile';

export interface NavItem {
  key: NavKey;
  label: string;
  href: string;
}

export const DEFAULT_NAV_ITEMS: NavItem[] = [
  { key: 'matches', label: 'Matches', href: '/matches' },
  { key: 'chat', label: 'Chat', href: '/chat' },
  { key: 'games', label: 'Games', href: '/games' },
  { key: 'profile', label: 'Profile', href: '/profile' },
];

function NavIcon({ itemKey }: { itemKey: NavKey }) {
  switch (itemKey) {
    case 'matches':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7-4.35-9-9.5C1.5 7.5 4.5 4 8.2 4c2.1 0 3.4 1.1 3.8 2 .4-.9 1.7-2 3.8-2C19.5 4 22.5 7.5 21 11.5 19 16.65 12 21 12 21z" />
        </svg>
      );
    case 'chat':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8m-8 4h5m-9 6l1.5-4.5A8.5 8.5 0 1112 20.5c-1.4 0-2.7-.3-3.9-.9L4 20z" />
        </svg>
      );
    case 'games':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 12h4m-2-2v4m7-3h.01M17 13h.01M6 7h12a4 4 0 014 4v3a4 4 0 01-4 4h-2.5l-1.5-2h-4l-1.5 2H6a4 4 0 01-4-4v-3a4 4 0 014-4z" />
        </svg>
      );
    case 'profile':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 20a8 8 0 0116 0" />
        </svg>
      );
  }
}

export interface NavbarProps {
  items?: NavItem[];
  activeKey?: NavKey;
  onSelect?: (key: NavKey) => void;
  rightSlot?: ReactNode;
}

export function Navbar({
  items = DEFAULT_NAV_ITEMS,
  activeKey,
  onSelect,
  rightSlot,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <span className="text-xl font-bold tracking-tight text-midnight-indigo">
            DATE²
          </span>

          <nav aria-label="Primary navigation" className="hidden md:flex md:items-center md:gap-1">
            {items.map((item) => {
              const isActive = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelect?.(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo',
                    isActive
                      ? 'bg-lavender-mist font-bold text-midnight-indigo'
                      : 'font-normal text-slate hover:bg-surface hover:text-ink',
                  ].join(' ')}
                >
                  <NavIcon itemKey={item.key} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {rightSlot && <div className="flex items-center gap-3">{rightSlot}</div>}
      </div>
    </header>
  );
}

export interface BottomTabBarProps {
  items?: NavItem[];
  activeKey?: NavKey;
  onSelect?: (key: NavKey) => void;
  className?: string;
}

export function BottomTabBar({
  items = DEFAULT_NAV_ITEMS,
  activeKey,
  onSelect,
  className = '',
}: BottomTabBarProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className={[
        'border-t border-border bg-white px-2 py-1.5',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {items.map((item) => {
          const isActive = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect?.(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-xs transition-colors duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo',
                isActive
                  ? 'bg-lavender-mist font-bold text-deep-indigo'
                  : 'font-normal text-slate hover:bg-surface hover:text-ink',
              ].join(' ')}
            >
              <NavIcon itemKey={item.key} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
