import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, Toast } from '../components';
import { AuthShell } from '../components/AuthShell';
import { MOCK_ACCOUNT_PREVIEW } from '../data/mockAuth';

interface LoginErrors {
  identifier?: string;
  password?: string;
}

function validateIdentifier(value: string): string | undefined {
  if (!value.trim()) {
    return 'Please enter your username or email address.';
  }
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value) {
    return 'Please enter your password.';
  }
  if (value.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return undefined;
}

export function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [signedInPreview, setSignedInPreview] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: LoginErrors = {
      identifier: validateIdentifier(identifier),
      password: validatePassword(password),
    };
    setErrors(nextErrors);

    if (nextErrors.identifier || nextErrors.password) {
      return;
    }

    setSignedInPreview(true);
  };

  const displayHandle = identifier.includes('@')
    ? MOCK_ACCOUNT_PREVIEW.username
    : identifier.trim() || MOCK_ACCOUNT_PREVIEW.username;
  const displayEmail = identifier.includes('@')
    ? identifier.trim()
    : MOCK_ACCOUNT_PREVIEW.email;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue to DATE²."
      footer={
        <>
          New to DATE²?{' '}
          <Link
            to="/register"
            className="font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
          >
            Create an account
          </Link>
        </>
      }
    >
      {signedInPreview ? (
        <div className="space-y-5">
          <Toast
            variant="highlight"
            message={`Welcome back, ${MOCK_ACCOUNT_PREVIEW.displayName}!`}
          />

          <Card variant="surface" padding="sm">
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate">Username</dt>
                <dd className="font-bold text-ink">@{displayHandle}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate">Email</dt>
                <dd className="text-ink">{displayEmail}</dd>
              </div>
            </dl>
          </Card>

          <div className="space-y-3">
            <Link to="/matches" className="block">
              <Button variant="primary" fullWidth>
                Continue to Matches
              </Button>
            </Link>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                setSignedInPreview(false);
                setPassword('');
              }}
            >
              Switch account
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Input
            id="login-identifier"
            label="Username or Email Address"
            type="text"
            autoComplete="username"
            placeholder="Enter your username or email"
            value={identifier}
            error={errors.identifier}
            onChange={(e) => {
              const next = e.target.value;
              setIdentifier(next);
              if (errors.identifier) {
                setErrors((prev) => ({ ...prev, identifier: validateIdentifier(next) }));
              }
            }}
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-sm font-bold text-midnight-indigo"
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
              >
                Forgot password?
              </Link>
            </div>

            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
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
                className="absolute right-3 top-2.5 rounded px-1.5 py-0.5 text-xs font-bold text-deep-indigo hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <Button type="submit" variant="primary" fullWidth>
            Log in
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
