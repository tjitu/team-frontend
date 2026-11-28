'use client';

import { BrandLogo } from '@/components/brand-logo';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { ThemeToggle } from '@/components/theme-toggle';
import { markSessionStarted } from '@/lib/session';
import { clearSessionCache } from '@/lib/api';
import { checkLoginSession } from '@/lib/login-session';

function safeNextPath(value: string | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || value.startsWith('/login')) return '/';
  return value;
}

export function LoginForm({
  nextPath,
  initialError,
  initialNotice,
}: {
  nextPath?: string;
  initialError?: string;
  initialNotice?: string;
}) {
  const router = useRouter();
  const destination = safeNextPath(nextPath);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError ?? '');
  const [notice, setNotice] = useState(initialNotice ?? '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (initialNotice || initialError) return;
    try {
      void checkLoginSession(createSupabaseBrowserClient()).then(result => {
        if (!active) return;
        if (result.canRedirect) router.replace(destination);
        else if (result.message) setError(result.message);
      }).catch(() => {
        if (active) setError('Supabase Auth is unavailable. Reload the page and try again.');
      });
    } catch {
      if (active) setError('Supabase is not configured. Contact your administrator.');
    }
    return () => { active = false; };
  }, [destination, router, initialNotice, initialError]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const client = createSupabaseBrowserClient();
      let authError: Error | null = null;
      if (email.includes('@')) {
        const result = await client.auth.signInWithPassword({ email: email.trim(),password });
        authError = result.error;
      } else {
        const apiUrl = (process.env.NEXT_PUBLIC_TEAM_API_URL ?? 'http://localhost:3200/api').replace(/\/$/,'');
        const response = await fetch(`${apiUrl}/team/auth/username-session`,{ method: 'POST',headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: email.trim().toLowerCase(),password }) });
        const session = await response.json();
        if (!response.ok) throw new Error(session.message || 'Sign-in failed.');
        const result = await client.auth.setSession(session);
        authError = result.error;
      }
      if (authError) throw authError;
      const access = await checkLoginSession(client);
      if (!access.canRedirect) throw new Error(access.message || 'Sign in again to access Team.');
      clearSessionCache();
      markSessionStarted();
      router.replace(destination);
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      if (/invalid login credentials/i.test(message)) setError('The email or password is incorrect.');
      else if (/email not confirmed/i.test(message)) setError('Confirm your email address before signing in.');
      else if (/fetch/i.test(message)) setError('Supabase Auth is unavailable. Check your connection and try again.');
      else setError(message || 'Sign-in failed. Check your account details.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-aside">
        <a className="brand auth-brand" href="/" aria-label="JituPTN Team Platform">
          <BrandLogo size={36} showText />
        </a>
        <div className="auth-aside-copy">
          <h2>A well-organized workspace for teams in motion.</h2>
          <p>Plan projects, organize work, and track team progress in one place.</p>
        </div>
      </aside>
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-card-toolbar"><ThemeToggle /></div>
        <div className="auth-heading">
          <h1 id="login-title">Sign in to your workspace</h1>
          <p>Sign in with an account that has access to JituPTN Team Platform.</p>
        </div>
        <form className="form-stack auth-form" onSubmit={signIn}>
          {notice && <p className="inline-message info" role="status">{notice}</p>}
          {error && <p className="inline-message error" role="alert">{error}</p>}
          <label className="field-label" htmlFor="login-email">Email or username
            <input id="login-email" className="field-input" type="text" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="field-label" htmlFor="login-password">Password
            <input id="login-password" className="field-input" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          <button className="button button-primary auth-submit" disabled={loading}>
            {loading ? 'Checking account…' : 'Sign in'}
          </button>
        </form>
        <p className="auth-footnote">Accounts are managed by a JituPTN Team Platform administrator.</p>
      </section>
    </div>
  );
}
