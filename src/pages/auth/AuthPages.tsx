import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { Avatar, Button, Input } from '@/src/components/ui/primitives';
import { ROLE_LABELS } from '@/src/lib/utils';
import { ArrowRight, CheckCircle2, Copy, ExternalLink, MailCheck, ShieldAlert, ShieldCheck } from 'lucide-react';
import firebaseConfig from '../../../firebase-applet-config.json';

function AuthShell({
  title,
  subtitle,
  maxWidth = 'sm:max-w-md',
  rightAside,
  children,
}: {
  title: string;
  subtitle: string;
  maxWidth?: string;
  rightAside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/50 to-sky-50/60 dark:from-slate-950 dark:via-indigo-950/25 dark:to-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className={`sm:mx-auto sm:w-full ${maxWidth}`}>
        <div className="flex items-center justify-center gap-2.5 mb-7">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-600 text-white flex items-center justify-center font-display font-bold text-base shadow-sm">
            K
          </div>
          <span className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Kestrel CRM
          </span>
        </div>

        <div className={rightAside ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch' : ''}>
          <div
            className={`${
              rightAside ? 'lg:col-span-6' : ''
            } bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm`}
          >
            <div className="mb-6">
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
            </div>
            {children}
          </div>
          {rightAside && <div className="lg:col-span-6">{rightAside}</div>}
        </div>
      </div>
    </div>
  );
}

const DEMO_ROLE_TEXT: Record<string, string> = {
  owner: 'text-indigo-600 dark:text-indigo-400',
  manager: 'text-emerald-600 dark:text-emerald-400',
  member: 'text-sky-600 dark:text-sky-400',
  viewer: 'text-amber-600 dark:text-amber-400',
};

const DEMO_CARD_HOVER: Record<string, string> = {
  owner: 'hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30',
  manager: 'hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30',
  member: 'hover:border-sky-300 dark:hover:border-sky-700 hover:bg-sky-50/40 dark:hover:bg-sky-950/30',
  viewer: 'hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50/40 dark:hover:bg-amber-950/30',
};

function mapFirebaseAuthError(err: unknown): {
  message: string;
  showProviderHelp?: boolean;
  showDomainHelp?: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return {
      message: 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In below, or enable Email/Password under Firebase Authentication > Sign-in method.',
      showProviderHelp: true,
    };
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return { message: 'Incorrect email or password.' };
  }
  if (raw.includes('auth/email-already-in-use')) {
    return { message: 'An account with this email already exists. Try signing in instead.' };
  }
  if (raw.includes('auth/weak-password')) {
    return { message: 'Password must be at least 6 characters.' };
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return { message: 'Sign-in popup was closed before completing authentication.' };
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return {
      message: `Domain "${typeof window !== 'undefined' ? window.location.hostname : ''}" is not authorized in Firebase Auth yet.`,
      showDomainHelp: true,
    };
  }
  return { message: raw };
}

function UnauthorizedDomainAlert() {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const consoleUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

  const copyDomain = async () => {
    if (!hostname) return;
    try {
      await navigator.clipboard.writeText(hostname);
      toast.success(`Copied "${hostname}"`);
    } catch {
      toast.info(`Copy manually: ${hostname}`);
    }
  };

  return (
    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-900 dark:text-rose-200 space-y-2.5">
      <div className="flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold">Authorize this domain in Firebase Auth</div>
          <p className="text-rose-700 dark:text-rose-300 leading-relaxed">
            In Firebase Console, make sure project{' '}
            <code className="font-mono font-semibold bg-rose-100 dark:bg-rose-900/60 px-1 py-0.5 rounded">
              {firebaseConfig.projectId}
            </code>{' '}
            is selected, then go to Authentication &rarr; Settings &rarr; Authorized domains and add:
          </p>
        </div>
      </div>

      {hostname && (
        <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-lg px-2.5 py-1.5">
          <code className="font-mono text-[11px] text-slate-900 dark:text-slate-100 truncate">
            {hostname}
          </code>
          <button
            type="button"
            onClick={copyDomain}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            Copy
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <a
          href={consoleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-rose-800 dark:text-rose-200 underline hover:opacity-80"
        >
          Open Firebase Authorized Domains
          <ExternalLink className="w-3 h-3" />
        </a>
        <span className="text-[11px] text-rose-700 dark:text-rose-300">
          Or click any Instant Demo Account &rarr;
        </span>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signInWithGoogle, signInWithEmail, demoAccounts, signInAsDemoAccount } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [providerHelp, setProviderHelp] = useState(false);
  const [domainHelp, setDomainHelp] = useState(false);

  const nextUrl = searchParams.get('redirect') || '/dashboard';

  const handleGoogle = async () => {
    setLoading(true);
    setDomainHelp(false);
    try {
      await signInWithGoogle();
      navigate(nextUrl, { replace: true });
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped.showDomainHelp) setDomainHelp(true);
      toast.error(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setProviderHelp(false);
    try {
      await signInWithEmail(email, password);
      navigate(nextUrl, { replace: true });
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped.showProviderHelp) setProviderHelp(true);
      toast.error(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoEnter = (accountId: string, name: string, role: string) => {
    signInAsDemoAccount(accountId);
    toast.success(`Signed into Dhaka Demo Workspace as ${name} (${role}).`);
    navigate(nextUrl, { replace: true });
  };

  const demoPanel = (
    <div className="h-full bg-gradient-to-b from-white via-white to-indigo-50/35 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
      <div>
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Instant Demo Accounts
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Explore the Dhaka Demo Workspace with pre-loaded Bangladesh contacts, companies, deals, lists, and automations.
          </p>
        </div>

        <div className="space-y-2.5">
          {demoAccounts.map((acct) => (
            <button
              key={acct.uid}
              type="button"
              onClick={() => handleDemoEnter(acct.uid, acct.displayName, ROLE_LABELS[acct.role])}
              className={`w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 transition-all duration-150 hover:shadow-xs flex items-center gap-3.5 cursor-pointer group ${DEMO_CARD_HOVER[acct.role] || ''}`}
            >
              <Avatar src={acct.photoURL} name={acct.displayName} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {acct.displayName}
                  </span>
                  <span className={`text-xs font-semibold shrink-0 ${DEMO_ROLE_TEXT[acct.role] || 'text-slate-700'}`}>
                    {ROLE_LABELS[acct.role]}
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {acct.jobTitle} · {acct.email}
                </div>
                <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  {acct.roleSummary}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 shrink-0 transition-all" />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Demo accounts run in a local sandbox workspace so you can test every role safely without affecting live database records.
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Link to="/project-guide" className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
            Project Guide, Roadmap &amp; Viva Q&amp;A (EN / বাংলা)
          </Link>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await fetch('/Kestrel-CRM-Viva-Roadmap-EN-BN.pdf');
                if (!res.ok) throw new Error('Download failed');
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'Kestrel-CRM-Viva-Roadmap-EN-BN.pdf';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              } catch {
                const a = document.createElement('a');
                a.href = '/Kestrel-CRM-Viva-Roadmap-EN-BN.pdf';
                a.download = 'Kestrel-CRM-Viva-Roadmap-EN-BN.pdf';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
              }
            }}
            className="font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer bg-transparent border-0 p-0"
          >
            Download Bilingual PDF
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AuthShell
      title="Sign in to your workspace"
      subtitle="Manage contacts, pipelines, custom lists, and team workflows."
      maxWidth="sm:max-w-4xl"
      rightAside={demoPanel}
    >
      <div className="space-y-5">
        <Button
          type="button"
          variant="outline"
          className="w-full h-10"
          onClick={handleGoogle}
          disabled={loading}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          Continue with Google
        </Button>

        {domainHelp && <UnauthorizedDomainAlert />}

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="shrink mx-3 text-xs text-slate-400">or sign in with email</span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Work Email
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ziad@company.com.bd"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          {providerHelp && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
              To enable Email/Password login, open your Firebase Console &rarr; Authentication &rarr; Sign-in method &rarr; enable Email/Password. Google Sign-In works immediately.
            </div>
          )}

          <Button type="submit" className="w-full h-10" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Need an account?{' '}
          <Link to="/register" className="font-medium text-slate-900 dark:text-slate-100 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { signInWithGoogle, registerWithEmail } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [providerHelp, setProviderHelp] = useState(false);
  const [domainHelp, setDomainHelp] = useState(false);

  const handleGoogle = async () => {
    setLoading(true);
    setDomainHelp(false);
    try {
      await signInWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped.showDomainHelp) setDomainHelp(true);
      toast.error(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setProviderHelp(false);
    try {
      await registerWithEmail(name, email, password);
      toast.success('Account created! Please verify your email address.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      if (mapped.showProviderHelp) setProviderHelp(true);
      toast.error(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your Kestrel CRM account"
      subtitle="Set up a collaborative CRM workspace for your revenue team."
    >
      <div className="space-y-5">
        <Button type="button" variant="outline" className="w-full h-10" onClick={handleGoogle} disabled={loading}>
          Continue with Google
        </Button>

        {domainHelp && <UnauthorizedDomainAlert />}

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="shrink mx-3 text-xs text-slate-400">or register with email</span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Tariqul Islam" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tariq@company.com.bd" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
            <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 characters" />
          </div>

          {providerHelp && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
              Enable Email/Password in Firebase Console &rarr; Authentication &rarr; Sign-in method, or use Google Sign-In above.
            </div>
          )}

          <Button type="submit" className="w-full h-10" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-slate-900 dark:text-slate-100 hover:underline">
            Sign in or try a demo account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { sendResetEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await sendResetEmail(email);
      setSent(true);
      toast.success('Password reset email dispatched.');
    } catch (err) {
      toast.error(mapFirebaseAuthError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="We will send a secure reset link to your email address.">
      {sent ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>Check your inbox for a password reset link sent to <strong>{email}</strong>.</div>
          </div>
          <Link to="/login" className="block">
            <Button variant="outline" className="w-full">Return to Sign In</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ziad@company.com.bd" />
          </div>
          <Button type="submit" className="w-full h-10" disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </Button>
          <p className="text-center text-xs text-slate-500">
            <Link to="/login" className="hover:underline">Back to Sign In</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export function EmailVerificationGate() {
  const { user, resendVerification, refreshUser, logout } = useAuth();
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    try {
      const verified = await refreshUser();
      if (verified) {
        toast.success('Email verified! Loading workspace...');
      } else {
        toast.info('Email is not verified yet. Please click the link in your inbox.');
      }
    } catch (err) {
      toast.error(mapFirebaseAuthError(err).message);
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendVerification();
      toast.success('Verification email resent.');
    } catch (err) {
      toast.error(mapFirebaseAuthError(err).message);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Verify your email address"
      subtitle="Workspace security requires a verified email before accessing CRM records."
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
          <MailCheck className="w-5 h-5 shrink-0 mt-0.5 text-slate-600 dark:text-slate-400" />
          <div>
            We sent a verification link to <strong>{user?.email}</strong>. Open the link, then click refresh below.
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Button onClick={handleCheck} disabled={checking || resending} className="w-full">
            <ShieldCheck className="w-4 h-4" />
            {checking ? 'Checking...' : "I've Verified — Refresh Status"}
          </Button>
          <Button variant="outline" onClick={handleResend} disabled={resending || checking}>
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </Button>
          <Button variant="ghost" onClick={logout}>
            Sign Out
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
