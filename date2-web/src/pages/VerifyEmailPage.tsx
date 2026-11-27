import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, Toast } from '../components';
import { AuthShell } from '../components/AuthShell';
import { MOCK_ACCOUNT_PREVIEW } from '../data/mockAuth';

const RESEND_COOLDOWN_SECONDS = 60;

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return undefined;
}

function validateOtp(value: string): string | undefined {
  if (!/^\d{6}$/.test(value.trim())) {
    return 'Enter the 6-digit verification code.';
  }
  return undefined;
}

export function VerifyEmailPage() {
  const [email, setEmail] = useState(MOCK_ACCOUNT_PREVIEW.email);
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN_SECONDS);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [otpError, setOtpError] = useState<string | undefined>();
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResendNotice(null);

    const nextEmailError = validateEmail(email);
    const nextOtpError = validateOtp(otp);
    setEmailError(nextEmailError);
    setOtpError(nextOtpError);

    if (nextEmailError || nextOtpError) {
      return;
    }

    setIsVerified(true);
  };

  const handleResend = () => {
    const nextEmailError = validateEmail(email);
    if (nextEmailError) {
      setEmailError(nextEmailError);
      return;
    }
    setCountdown(RESEND_COOLDOWN_SECONDS);
    setResendNotice(`A new 6-digit code was sent to ${email.trim()}.`);
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your inbox."
      footer={
        <Link
          to="/login"
          className="font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          Back to Log in
        </Link>
      }
    >
      {isVerified ? (
        <div className="space-y-5">
          <Toast
            variant="highlight"
            message="Email verified! Your account is ready for the next step."
          />
          <Card variant="surface" padding="sm">
            <p className="text-sm text-slate">
              Verified email:{' '}
              <span className="font-bold text-ink">{email.trim()}</span>
            </p>
          </Card>
          <div className="space-y-3">
            <Link to="/security-check" className="block">
              <Button variant="primary" fullWidth>
                Continue to Security Check
              </Button>
            </Link>
            <Link to="/login" className="block">
              <Button variant="secondary" fullWidth>
                Back to Log in
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {resendNotice && (
            <Toast
              variant="default"
              message={resendNotice}
              onDismiss={() => setResendNotice(null)}
            />
          )}

          <Input
            id="verify-email"
            label="Email Address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={emailError}
            onChange={(e) => {
              const next = e.target.value;
              setEmail(next);
              if (emailError) setEmailError(validateEmail(next));
            }}
          />

          <Input
            id="verify-otp"
            label="6-Digit Verification Code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="123456"
            value={otp}
            error={otpError}
            helperText="Enter any 6 digits to preview the verified state."
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
              setOtp(digitsOnly);
              if (otpError) setOtpError(validateOtp(digitsOnly));
            }}
          />

          <Button type="submit" variant="primary" fullWidth>
            Verify Email
          </Button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-slate">Didn&apos;t receive a code?</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={countdown > 0}
              onClick={handleResend}
            >
              {countdown > 0
                ? `Resend in ${formatCountdown(countdown)}`
                : 'Resend code'}
            </Button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
