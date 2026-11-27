import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Select,
  Textarea,
  Toast,
} from '../components';
import {
  DISCOVERY_OPTIONS,
  GENDER_OPTIONS,
  INTEREST_TAGS,
} from '../data/mockOnboarding';

interface OnboardingErrors {
  firstName?: string;
  age?: string;
  city?: string;
}

export function PersonalInfoPage() {
  const [firstName, setFirstName] = useState('Maya');
  const [age, setAge] = useState('27');
  const [city, setCity] = useState('Seattle');
  const [bio, setBio] = useState(
    'Weekend museum wanderer, pour-over enthusiast, and board game strategist.'
  );
  const [gender, setGender] = useState('woman');
  const [lookingFor, setLookingFor] = useState('everyone');
  const [interests, setInterests] = useState<string[]>([
    'Coffee',
    'Art Galleries',
    'Board Games',
  ]);
  const [showAge, setShowAge] = useState(true);
  const [errors, setErrors] = useState<OnboardingErrors>({});
  const [saved, setSaved] = useState(false);

  const toggleInterest = (tag: string) => {
    setInterests((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= 5) return prev;
      return [...prev, tag];
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: OnboardingErrors = {};
    if (!firstName.trim()) nextErrors.firstName = 'Please enter your first name.';
    const parsedAge = Number(age);
    if (!age.trim() || Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 99) {
      nextErrors.age = 'Enter a valid age (18–99).';
    }
    if (!city.trim()) nextErrors.city = 'Please enter your city.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaved(true);
  };

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-6 lg:px-10">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between pb-6">
        <Link
          to="/login"
          className="text-xl font-bold tracking-tight text-midnight-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          DATE²
        </Link>
        <Link
          to="/design-system"
          className="text-xs font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          Design System
        </Link>
      </header>

      <main className="mx-auto w-full max-w-5xl space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-deep-indigo">
            Profile Setup
          </p>
          <h1 className="text-2xl font-bold text-midnight-indigo sm:text-3xl">
            Personal Information
          </h1>
          <p className="text-sm text-slate">
            Tell potential matches a bit about yourself and your discovery preferences.
          </p>
        </div>

        {saved && (
          <Toast
            variant="highlight"
            message="Profile preferences saved! You are ready to explore Matches."
          />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card padding="lg" className="lg:col-span-7">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  id="onboard-name"
                  label="First Name"
                  value={firstName}
                  error={errors.firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <Input
                  id="onboard-age"
                  label="Age"
                  type="number"
                  min={18}
                  max={99}
                  value={age}
                  error={errors.age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>

              <Input
                id="onboard-city"
                label="City"
                value={city}
                error={errors.city}
                onChange={(e) => setCity(e.target.value)}
              />

              <Textarea
                id="onboard-bio"
                label="About You"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  id="onboard-gender"
                  label="I am"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  options={GENDER_OPTIONS}
                />
                <Select
                  id="onboard-looking-for"
                  label="Show me"
                  value={lookingFor}
                  onChange={(e) => setLookingFor(e.target.value)}
                  options={DISCOVERY_OPTIONS}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-midnight-indigo">
                    Interests (up to 5)
                  </span>
                  <span className="text-xs text-slate">{interests.length}/5 selected</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_TAGS.map((tag) => {
                    const selected = interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        aria-pressed={selected}
                        className={[
                          'rounded-full border px-3 py-1 text-xs font-bold transition-colors duration-150',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo',
                          selected
                            ? 'border-signature-violet bg-signature-violet text-white'
                            : 'border-border bg-white text-deep-indigo hover:bg-lavender-mist',
                        ].join(' ')}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-midnight-indigo">Show my age</p>
                  <p className="text-xs text-slate">Display your age on your profile card</p>
                </div>
                <Button
                  type="button"
                  variant={showAge ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setShowAge((prev) => !prev)}
                >
                  {showAge ? 'Visible' : 'Hidden'}
                </Button>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-between">
                <Link to="/security-check">
                  <Button type="button" variant="ghost">
                    Back
                  </Button>
                </Link>
                <div className="flex gap-3">
                  <Button type="submit" variant="primary">
                    Save Profile
                  </Button>
                  {saved && (
                    <Link to="/matches">
                      <Button type="button" variant="secondary">
                        Go to Matches
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </form>
          </Card>

          <aside className="lg:col-span-5">
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-deep-indigo">
                  Live Profile Preview
                </p>
                <Badge variant="aqua">Verified</Badge>
              </div>

              <div className="flex items-center gap-4">
                <Avatar alt={firstName || 'User'} size="lg" online />
                <div>
                  <h2 className="text-xl font-bold text-midnight-indigo">
                    {firstName.trim() || 'Your Name'}
                    {showAge && age ? `, ${age}` : ''}
                  </h2>
                  <p className="text-sm text-slate">{city.trim() || 'Your City'}</p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-charcoal">
                {bio.trim() || 'Your short bio will appear here.'}
              </p>

              <div className="flex flex-wrap gap-2">
                {interests.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </Card>
          </aside>
        </div>
      </main>
    </div>
  );
}
