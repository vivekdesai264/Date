import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Input, Toast } from '../components';
import { AuthShell } from '../components/AuthShell';
import { TAKEN_USERNAMES } from '../data/mockAuth';

interface RegisterErrors {
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function validateUsername(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Please choose a username.';
  if (trimmed.length < 3) return 'Username must be at least 3 characters.';
  if (!/^[a-zA-Z0-9._]+$/.test(trimmed)) {
    return 'Use only letters, numbers, dots, or underscores.';
  }
  if (TAKEN_USERNAMES.includes(trimmed.toLowerCase())) {
    return 'This username is already taken.';
  }
  return undefined;
}

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value) return 'Please create a password.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  return undefined;
}

function validateConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return undefined;
}

function getPasswordStrength(password: string): { label: string; segments: number } {
  if (!password) return { label: 'Enter a password', segments: 0 };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { label: 'Weak', segments: 1 };
  if (score === 2) return { label: 'Good', segments: 2 };
  return { label: 'Strong', segments: 3 };
}

export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const trimmedUsername = username.trim();
  const usernameFormatValid =
    trimmedUsername.length >= 3 && /^[a-zA-Z0-9._]+$/.test(trimmedUsername);
  const usernameAvailable =
    usernameFormatValid && !TAKEN_USERNAMES.includes(trimmedUsername.toLowerCase());
  const strength = getPasswordStrength(password);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: RegisterErrors = {
      username: validateUsername(username),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validateConfirm(password, confirmPassword),
    };
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setSubmitted(true);
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join DATE² in just a few steps."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
          >
            Log in
          </Link>
        </>
      }
    >
      {submitted ? (
        <div className="space-y-5">
          <Toast
            variant="highlight"
            message="Account created! Next, verify your email address."
          />
          <Card variant="surface" padding="sm">
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate">Username</dt>
                <dd className="font-bold text-ink">@{trimmedUsername}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate">Email</dt>
                <dd className="text-ink">{email.trim()}</dd>
              </div>
            </dl>
          </Card>
          <div className="space-y-3">
            <Link to="/verify-email" className="block">
              <Button variant="primary" fullWidth>
                Continue to Verify Email
              </Button>
            </Link>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setSubmitted(false)}
            >
              Edit details
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="reg-username"
                className="block text-sm font-bold text-midnight-indigo"
              >
                Username
              </label>
              {usernameFormatValid && (
                <Badge variant={usernameAvailable ? 'aqua' : 'orchid'}>
                  {usernameAvailable ? 'Available' : 'Taken'}
                </Badge>
              )}
            </div>
            <Input
              id="reg-username"
              type="text"
              autoComplete="username"
              placeholder="e.g. alex.rivera"
              value={username}
              error={errors.username}
              onChange={(e) => {
                const next = e.target.value;
                setUsername(next);
                if (errors.username) {
                  setErrors((prev) => ({ ...prev, username: validateUsername(next) }));
                }
              }}
            />
          </div>

          <Input
            id="reg-email"
            label="Email Address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={errors.email}
            onChange={(e) => {
              const next = e.target.value;
              setEmail(next);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: validateEmail(next) }));
              }
            }}
          />

          <div className="space-y-2">
            <div className="relative">
              <Input
                id="reg-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                error={errors.password}
                className="pr-16"
                onChange={(e) => {
                  const next = e.target.value;
                  setPassword(next);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: validatePassword(next) }));
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-9 rounded px-1.5 py-0.5 text-xs font-bold text-deep-indigo hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {password && (
              <div className="space-y-1">
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={[
                        'h-1.5 rounded-full',
                        step <= strength.segments
                          ? strength.segments === 3
                            ? 'bg-aqua'
                            : 'bg-signature-violet'
                          : 'bg-surface',
                      ].join(' ')}
                    />
                  ))}
                </div>
                <p className="text-xs text-slate">Strength: {strength.label}</p>
              </div>
            )}
          </div>

          <Input
            id="reg-confirm-password"
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) => {
              const next = e.target.value;
              setConfirmPassword(next);
              if (errors.confirmPassword) {
                setErrors((prev) => ({
                  ...prev,
                  confirmPassword: validateConfirm(password, next),
                }));
              }
            }}
          />

          <Button type="submit" variant="primary" fullWidth>
            Create account
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
