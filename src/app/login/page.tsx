import { LoginForm } from '@/components/login-form';
import { loginErrorMessage } from '@/lib/login-session';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; reason?: string }>;
}) {
  const { next, error, reason } = await searchParams;
  const initialNotice =
    reason === 'inactivity'
      ? 'You have been logged out after 12 hours of inactivity in this browser.'
      : reason === 'session-expired' ? 'Your session has expired. Sign in again.' : undefined;

  return (
    <LoginForm
      nextPath={next}
      initialError={loginErrorMessage(error)}
      initialNotice={initialNotice}
    />
  );
}
