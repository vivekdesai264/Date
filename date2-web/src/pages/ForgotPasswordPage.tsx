import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, Toast } from '../components';
import { AuthShell } from '../components/AuthShell';

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return undefined;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextError = validateEmail(email);
    setError(nextError);
    if (nextError) return;
    setSent(true);
  };

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email address and we will send reset instructions."
      footer={
        <Link
          to="/login"
          className="font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          Back to Log in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-5">
          <Toast
            variant="highlight"
            message="Reset instructions sent! Check your inbox."
          />
          <Card variant="surface" padding="sm">
            <p className="text-sm text-slate">
              Instructions were sent to{' '}
              <span className="font-bold text-ink">{email.trim()}</span>.
            </p>
          </Card>
          <div className="space-y-3">
            <Link to="/reset-password" className="block">
              <Button variant="primary" fullWidth>
                Preview Reset Password
              </Button>
            </Link>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setSent(false)}
            >
              Try another email
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Input
            id="forgot-email"
            label="Email Address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={error}
            onChange={(e) => {
              const next = e.target.value;
              setEmail(next);
              if (error) setError(validateEmail(next));
            }}
          />

          <Button type="submit" variant="primary" fullWidth>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
