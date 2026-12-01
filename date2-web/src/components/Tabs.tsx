export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export function Tabs({ items, activeId, onChange }: TabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Content tabs"
      className="inline-flex rounded-lg border border-border bg-surface p-1"
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={[
              'rounded-md px-4 py-1.5 text-sm transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo',
              isActive
                ? 'bg-white font-bold text-midnight-indigo shadow-[0_1px_3px_rgba(4,5,21,0.08)]'
                : 'font-normal text-slate hover:text-ink',
            ].join(' ')}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
