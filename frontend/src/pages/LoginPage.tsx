import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2, LogIn, ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useAuth } from '../context/AuthContext';
import styles from './AuthPages.module.css';

function sanitizeRedirect(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
}

export function LoginPage() {
  const { login } = useAuth();
  const { isAdminAuthenticated, loading: adminLoading, login: adminLogin } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stateFrom = (location.state as { from?: string } | null)?.from;
  const redirectTo = sanitizeRedirect(searchParams.get('redirect') || stateFrom);
  const fromCheckout = redirectTo.startsWith('/checkout');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!adminLoading && isAdminAuthenticated && !fromCheckout) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const value = identifier.trim();
      if (value.includes('@')) {
        await adminLogin(value, password);
        navigate('/admin', { replace: true });
      } else {
        const phone = value.replace(/\D/g, '');
        await login(phone, password);
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.iconCircle} aria-hidden="true">
            <LogIn size={24} />
          </div>
          <h1 className={styles.title}>Sign In</h1>
          <p className={styles.subtitle}>Enter your mobile number or email ID to continue</p>
        </div>

        {fromCheckout && (
          <div className={styles.noticeBanner} role="status">
            <ShieldCheck size={16} />
            <span>
              Please sign in or create an account to continue to payment &amp; checkout.
            </span>
          </div>
        )}

        {error && (
          <div className={styles.errorBanner} role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className={styles.form} onSubmit={(e) => void handleSubmit(e)}>
          <div className={styles.field}>
            <label htmlFor="login-identifier" className={styles.label}>
              Mobile Number or Email
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              placeholder="9876543210 or email address"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className={styles.input}
              autoComplete="username"
            />
          </div>

          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor="login-password" className={styles.label}>
                Password
              </label>
              <Link
                to={`/forgot-password${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
                className={styles.forgotLink}
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={16} className={styles.spin} />
                <span>Signing In…</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>

        <div className={styles.footer}>
          New to VoltCraft?{' '}
          <Link
            to={`/register${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
            className={styles.footerLink}
          >
            Create an account
          </Link>
        </div>
      </div>
    </section>
  );
}
