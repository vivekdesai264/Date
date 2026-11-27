import { Link } from 'react-router-dom';
import { Button, Card } from '../components';

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-ink">
      <Card padding="lg" className="w-full max-w-md space-y-5 text-center">
        <p className="text-sm font-bold uppercase tracking-wider text-deep-indigo">
          404
        </p>
        <h1 className="text-2xl font-bold text-midnight-indigo">
          Page not found
        </h1>
        <p className="text-sm text-slate">
          The page you are looking for does not exist or has not been created yet.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to="/login">
            <Button variant="primary">Go to Login</Button>
          </Link>
          <Link to="/design-system">
            <Button variant="secondary">View Design System</Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}
