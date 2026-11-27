import { useState } from 'react';
import {
  Avatar,
  Badge,
  BottomTabBar,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Navbar,
  PageLayout,
  Select,
  SkeletonCard,
  Tabs,
  Textarea,
  Toast,
  type NavKey,
} from '../components';
import { COLOR_TOKENS, TYPOGRAPHY_SAMPLES, type ColorToken } from '../data/designTokens';

const CATEGORIES: Array<ColorToken['category']> = ['Brand', 'Neutrals', 'Accents'];

export function DesignSystemPage() {
  const [activeNav, setActiveNav] = useState<NavKey>('matches');
  const [activeTab, setActiveTab] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showToast, setShowToast] = useState(true);
  const [selectedInterest, setSelectedInterest] = useState('coffee');

  return (
    <PageLayout
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      rightSlot={<Badge variant="aqua">Design System</Badge>}
    >
      <div className="space-y-12">
        <header className="border-b border-border pb-6">
          <p className="text-sm font-bold uppercase tracking-wider text-deep-indigo">
            DATE² Design System
          </p>
          <h1 className="mt-2 text-3xl font-bold text-midnight-indigo">
            Tokens, Typography &amp; Reusable Components
          </h1>
          <p className="mt-2 text-base text-slate">
            Source-of-truth color palette, Helvetica typography (400 &amp; 700), and Stage 2 UI components.
          </p>
        </header>

        {/* Color Palette */}
        <section aria-labelledby="colors-heading" className="space-y-8">
          <h2 id="colors-heading" className="text-2xl font-bold text-midnight-indigo">
            Color Palette
          </h2>

          {CATEGORIES.map((category) => {
            const tokens = COLOR_TOKENS.filter((t) => t.category === category);
            return (
              <div key={category} className="space-y-3">
                <h3 className="text-lg font-bold text-charcoal">{category}</h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {tokens.map((token) => (
                    <Card key={`${token.category}-${token.name}`} padding="none" className="overflow-hidden">
                      <div
                        className={`h-20 w-full border-b border-border ${token.tailwindClass}`}
                        aria-label={`${token.name} swatch`}
                      />
                      <div className="p-3">
                        <p className="text-sm font-bold text-ink">{token.name}</p>
                        <p className="mt-0.5 text-xs text-slate">{token.hex}</p>
                        <p className="mt-1 text-xs text-muted">{token.cssVar}</p>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        {/* Typography */}
        <section aria-labelledby="typography-heading" className="space-y-4">
          <div>
            <h2 id="typography-heading" className="text-2xl font-bold text-midnight-indigo">
              Typography
            </h2>
            <p className="mt-1 text-sm text-slate">
              Font family: Helvetica, Helvetica Neue, Arial, sans-serif — Weights: 400 (Regular) and 700 (Bold) only.
            </p>
          </div>

          <Card padding="none" className="divide-y divide-border overflow-hidden">
            {TYPOGRAPHY_SAMPLES.map((sample) => (
              <div
                key={sample.label}
                className="flex flex-col gap-2 p-5 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <div className="w-48 shrink-0">
                  <p className="text-sm font-bold text-deep-indigo">{sample.label}</p>
                  <p className="text-xs text-muted">{sample.weightLabel}</p>
                </div>
                <p className={`${sample.sizeClass} ${sample.weightClass} text-ink`}>
                  DATE² — Intentional connections, thoughtfully matched.
                </p>
              </div>
            ))}
          </Card>
        </section>

        {/* Buttons */}
        <section aria-labelledby="buttons-heading" className="space-y-4">
          <h2 id="buttons-heading" className="text-2xl font-bold text-midnight-indigo">
            Buttons
          </h2>
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary Action</Button>
              <Button variant="secondary">Secondary Action</Button>
              <Button variant="ghost">Ghost Action</Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
            </div>
          </Card>
        </section>

        {/* Form Controls */}
        <section aria-labelledby="forms-heading" className="space-y-4">
          <h2 id="forms-heading" className="text-2xl font-bold text-midnight-indigo">
            Form Controls
          </h2>
          <Card className="grid gap-5 md:grid-cols-2">
            <Input
              label="Display Name"
              placeholder="Enter your first name"
              helperText="Shown on your DATE² profile card."
            />
            <Select
              label="Favorite First Date"
              value={selectedInterest}
              onChange={(e) => setSelectedInterest(e.target.value)}
              options={[
                { value: 'coffee', label: 'Coffee & Walk' },
                { value: 'museum', label: 'Art Gallery' },
                { value: 'dinner', label: 'Casual Dinner' },
              ]}
            />
            <div className="md:col-span-2">
              <Textarea
                label="About You"
                placeholder="Share two things you love doing on weekends..."
              />
            </div>
          </Card>
        </section>

        {/* Cards & Badges */}
        <section aria-labelledby="cards-badges-heading" className="space-y-4">
          <h2 id="cards-badges-heading" className="text-2xl font-bold text-midnight-indigo">
            Cards &amp; Badges
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card variant="white" className="space-y-3">
              <h3 className="text-base font-bold text-midnight-indigo">White Card</h3>
              <p className="text-sm text-slate">
                Default container with White background, Border outline, and soft shadow.
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge>Default Chip</Badge>
                <Badge variant="aqua">Aqua Highlight</Badge>
                <Badge variant="orchid">Orchid Highlight</Badge>
              </div>
            </Card>
            <Card variant="surface" className="space-y-3">
              <h3 className="text-base font-bold text-midnight-indigo">Surface Card</h3>
              <p className="text-sm text-slate">
                Secondary surface container for grouped metadata and subtle contrast.
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge>92% Match</Badge>
                <Badge variant="aqua">Verified</Badge>
              </div>
            </Card>
          </div>
        </section>

        {/* Navigation Preview */}
        <section aria-labelledby="navigation-heading" className="space-y-4">
          <h2 id="navigation-heading" className="text-2xl font-bold text-midnight-indigo">
            Navigation (Navbar &amp; Bottom Tab Bar)
          </h2>
          <Card padding="none" className="overflow-hidden">
            <Navbar activeKey={activeNav} onSelect={setActiveNav} />
            <div className="border-t border-border bg-canvas p-4 text-sm text-slate">
              Active tab: <span className="font-bold text-midnight-indigo">{activeNav}</span>
            </div>
            <BottomTabBar activeKey={activeNav} onSelect={setActiveNav} />
          </Card>
        </section>

        {/* Avatars, Tabs, Toast, Modal */}
        <section aria-labelledby="feedback-heading" className="space-y-4">
          <h2 id="feedback-heading" className="text-2xl font-bold text-midnight-indigo">
            Avatars, Tabs, Toast &amp; Modal
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="space-y-5">
              <div className="flex items-center gap-4">
                <Avatar alt="Maya Lin" size="sm" />
                <Avatar alt="Jordan Park" size="md" online />
                <Avatar alt="Elena Vance" size="lg" online />
              </div>

              <Tabs
                items={[
                  { id: 'all', label: 'All' },
                  { id: 'unread', label: 'Unread' },
                  { id: 'favorites', label: 'Favorites' },
                ]}
                activeId={activeTab}
                onChange={setActiveTab}
              />

              <div>
                <Button variant="secondary" onClick={() => setIsModalOpen(true)}>
                  Open Sample Modal
                </Button>
              </div>
            </Card>

            <Card className="space-y-4">
              {showToast ? (
                <Toast
                  variant="highlight"
                  message="New match! You and Jordan both like Art Galleries."
                  onDismiss={() => setShowToast(false)}
                />
              ) : (
                <Button variant="ghost" onClick={() => setShowToast(true)}>
                  Show Toast Again
                </Button>
              )}
              <Toast message="Profile changes saved locally." />
            </Card>
          </div>
        </section>

        {/* Empty State & Skeleton */}
        <section aria-labelledby="states-heading" className="space-y-4">
          <h2 id="states-heading" className="text-2xl font-bold text-midnight-indigo">
            Empty State &amp; Skeleton Loader
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <EmptyState
              title="No messages yet"
              description="Start a conversation or play an icebreaker game to break the ice."
              action={<Button variant="primary">Explore Matches</Button>}
            />
            <SkeletonCard />
          </div>
        </section>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Sample DATE² Modal"
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setIsModalOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-slate">
          This reusable dialog supports Escape key closing, backdrop clicks, and Bright Indigo focus rings.
        </p>
      </Modal>
    </PageLayout>
  );
}
