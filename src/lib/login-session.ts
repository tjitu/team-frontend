import type { SupabaseClient } from '@supabase/supabase-js';

export type LoginSessionResult = { canRedirect: boolean; message?: string };
const accessMessage = 'Your account does not have active Team access. Contact an administrator.';
const expiredMessage = 'Your session has expired. Sign in again.';

export function loginErrorMessage(error: string | undefined) {
  if (error === 'auth-callback') return 'This sign-in link is invalid or has expired. Ask an administrator to resend the invitation.';
  if (error === 'account-access' || error === 'Account access unavailable') return accessMessage;
  return undefined;
}

export async function checkLoginSession(client: Pick<SupabaseClient, 'auth'>): Promise<LoginSessionResult> {
  // A cached session alone does not establish that Auth or the Team API accepts it.
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    if (error && ((error.status && error.status >= 400 && error.status < 500 && error.status !== 429) || error.name === 'AuthSessionMissingError')) {
      await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
    }
    if (error && error.name !== 'AuthSessionMissingError' && (!error.status || error.status >= 500 || error.status === 429)) {
      throw new Error('Supabase Auth is temporarily unavailable. Try signing in again.');
    }
    return { canRedirect: false, ...(error && error.name !== 'AuthSessionMissingError' ? { message: expiredMessage } : {}) };
  }
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError || !sessionData.session) return { canRedirect: false, message: expiredMessage };
  const base = (process.env.NEXT_PUBLIC_TEAM_API_URL ?? 'http://localhost:3200/api').replace(/\/$/, '');
  const response = await fetch(`${base}/team/me`, {
    headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, cache: 'no-store',
  });
  if (response.status === 401) return { canRedirect: false, message: expiredMessage };
  if (response.status === 403 || response.status === 404) return { canRedirect: false, message: accessMessage };
  if (!response.ok) throw new Error('Team access is temporarily unavailable. Try signing in again.');
  return { canRedirect: true };
}
