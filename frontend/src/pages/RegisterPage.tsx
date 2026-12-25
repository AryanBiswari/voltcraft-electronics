import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import styles from './AuthPages.module.css';

function sanitizeRedirect(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTo = sanitizeRedirect(searchParams.get('redirect'));
  const fromCheckout = redirectTo.startsWith('/checkout');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (phone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        phone,
        email: email.trim() || undefined,
        password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.iconCircle} aria-hidden="true">
            <UserPlus size={24} />
          </div>
          <h1 className={styles.title}>Create Account</h1>
          <p className={styles.subtitle}>
            Register with your mobile number to shop and pay securely
          </p>
        </div>

        {fromCheckout && (
          <div className={styles.noticeBanner} role="status">
            <ShieldCheck size={16} />
            <span>Create a quick account to complete your checkout payment.</span>
          </div>
        )}

        {error && (
          <div className={styles.errorBanner} role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className={styles.form} onSubmit={(e) => void handleRegister(e)}>
          <div className={styles.field}>
            <label htmlFor="reg-name" className={styles.label}>
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={styles.input}
              autoComplete="name"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="reg-phone" className={styles.label}>
              Mobile Number
            </label>
            <div className={styles.phoneWrap}>
              <span className={styles.countryCode}>+91</span>
              <input
                id="reg-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className={styles.phoneInput}
                autoComplete="tel-national"
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="reg-email" className={styles.label}>
              Email (optional)
            </label>
            <input
              id="reg-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={styles.input}
              autoComplete="email"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="reg-password" className={styles.label}>
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
              autoComplete="new-password"
            />
          </div>

          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={16} className={styles.spin} />
                <span>Creating Account…</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        <div className={styles.footer}>
          Already have an account?{' '}
          <Link
            to={`/login${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
            className={styles.footerLink}
          >
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
