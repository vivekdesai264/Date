import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Tabs,
  Toast,
} from '../components';
import { AppShell } from '../components/AppShell';
import { MOCK_MATCHES, type MatchProfile } from '../data/mockMatches';

export function MatchesPage() {
  const [tab, setTab] = useState('all');
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<MatchProfile | null>(null);
  const [matchedProfile, setMatchedProfile] = useState<MatchProfile | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const visibleMatches = MOCK_MATCHES.filter((profile) => {
    if (dismissedIds.includes(profile.id)) return false;
    if (tab === 'top') return profile.category === 'top';
    if (tab === 'new') return profile.category === 'new';
    return true;
  });

  const handlePass = (profile: MatchProfile) => {
    setDismissedIds((prev) => [...prev, profile.id]);
    setToastMessage(`Passed on ${profile.name}.`);
  };

  const handleLike = (profile: MatchProfile) => {
    setDismissedIds((prev) => [...prev, profile.id]);
    setMatchedProfile(profile);
  };

  return (
    <AppShell activeNav="matches">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-midnight-indigo sm:text-3xl">
              Discover Matches
            </h1>
            <p className="mt-1 text-sm text-slate">
              Curated profiles based on your interests and preferences.
            </p>
          </div>

          <Tabs
            items={[
              { id: 'all', label: 'All' },
              { id: 'top', label: 'Top Picks' },
              { id: 'new', label: 'New' },
            ]}
            activeId={tab}
            onChange={setTab}
          />
        </div>

        {toastMessage && (
          <Toast
            message={toastMessage}
            onDismiss={() => setToastMessage(null)}
          />
        )}

        {visibleMatches.length === 0 ? (
          <EmptyState
            title="You've viewed all matches here"
            description="Reset discovery to browse these profiles again or check another tab."
            action={
              <Button variant="primary" onClick={() => setDismissedIds([])}>
                Reset Discovery
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {visibleMatches.map((profile) => (
              <Card key={profile.id} className="flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <Avatar alt={profile.name} size="lg" online={profile.online} />
                      <div>
                        <h2 className="text-lg font-bold text-midnight-indigo">
                          {profile.name}, {profile.age}
                        </h2>
                        <p className="text-sm text-slate">
                          {profile.city} · {profile.distanceMiles} mi away
                        </p>
                      </div>
                    </div>
                    <Badge variant="aqua">{profile.compatibility}% Match</Badge>
                  </div>

                  <p className="text-sm leading-relaxed text-charcoal">{profile.bio}</p>

                  <div className="rounded-lg border border-border bg-surface p-3.5">
                    <p className="text-xs font-bold text-deep-indigo">
                      {profile.promptQuestion}
                    </p>
                    <p className="mt-1 text-sm text-ink">{profile.promptAnswer}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {profile.verified && <Badge variant="orchid">Verified</Badge>}
                    {profile.interests.map((interest) => (
                      <Badge key={interest}>{interest}</Badge>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 border-t border-border pt-4">
                  <Button
                    variant="ghost"
                    className="flex-1"
                    onClick={() => handlePass(profile)}
                  >
                    Pass
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => setSelectedProfile(profile)}
                  >
                    Details
                  </Button>
                  <Button
                    variant="primary"
                    className="flex-1"
                    onClick={() => handleLike(profile)}
                  >
                    Like
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedProfile)}
        onClose={() => setSelectedProfile(null)}
        title={selectedProfile ? `${selectedProfile.name}, ${selectedProfile.age}` : ''}
        footer={
          selectedProfile && (
            <>
              <Button variant="ghost" onClick={() => setSelectedProfile(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const current = selectedProfile;
                  setSelectedProfile(null);
                  handleLike(current);
                }}
              >
                Like {selectedProfile.name}
              </Button>
            </>
          )
        }
      >
        {selectedProfile && (
          <div className="space-y-4">
            <p className="text-sm text-slate">
              {selectedProfile.city} · {selectedProfile.distanceMiles} miles away ·{' '}
              <span className="font-bold text-midnight-indigo">
                {selectedProfile.compatibility}% compatibility
              </span>
            </p>
            <p className="text-sm text-charcoal">{selectedProfile.bio}</p>
            <div className="flex flex-wrap gap-2">
              {selectedProfile.interests.map((interest) => (
                <Badge key={interest}>{interest}</Badge>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(matchedProfile)}
        onClose={() => setMatchedProfile(null)}
        title="It's a Match!"
        footer={
          <>
            <Button variant="secondary" onClick={() => setMatchedProfile(null)}>
              Keep Browsing
            </Button>
            <Link to="/chat">
              <Button variant="primary" onClick={() => setMatchedProfile(null)}>
                Send a Message
              </Button>
            </Link>
          </>
        }
      >
        {matchedProfile && (
          <div className="space-y-4 text-center">
            <div className="flex justify-center">
              <Avatar alt={matchedProfile.name} size="lg" online={matchedProfile.online} />
            </div>
            <p className="text-sm text-charcoal">
              You and <span className="font-bold text-midnight-indigo">{matchedProfile.name}</span>{' '}
              liked each other ({matchedProfile.compatibility}% compatibility).
            </p>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
