import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Toast } from '../components';
import { AuthShell } from '../components/AuthShell';

interface ResetErrors {
  password?: string;
  confirmPassword?: string;
}

function validatePassword(value: string): string | undefined {
  if (!value) return 'Please enter a new password.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  return undefined;
}

function validateConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Please confirm your new password.';
  if (password !== confirm) return 'Passwords do not match.';
  return undefined;
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ResetErrors>({});
  const [updated, setUpdated] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: ResetErrors = {
      password: validatePassword(password),
      confirmPassword: validateConfirm(password, confirmPassword),
    };
    setErrors(nextErrors);
    if (nextErrors.password || nextErrors.confirmPassword) return;
    setUpdated(true);
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Choose a new password for your DATE² account."
      footer={
        <Link
          to="/login"
          className="font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          Back to Log in
        </Link>
      }
    >
      {updated ? (
        <div className="space-y-5">
          <Toast
            variant="highlight"
            message="Password updated! You can now sign in with your new password."
          />
          <Link to="/login" className="block">
            <Button variant="primary" fullWidth>
              Continue to Log in
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="relative">
            <Input
              id="reset-password"
              label="New Password"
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

          <Input
            id="reset-confirm-password"
            label="Confirm New Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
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
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
