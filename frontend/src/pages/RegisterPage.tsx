import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import styles from './AuthPages.module.css';

function sanitizeRedirect(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
}

export function RegisterPage() {
  const { sendOtp, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTo = sanitizeRedirect(searchParams.get('redirect'));
  const fromCheckout = redirectTo.startsWith('/checkout');

  const [step, setStep] = useState<'DETAILS' | 'OTP'>('DETAILS');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e?: FormEvent) => {
    e?.preventDefault();
    setError(null);
    setInfo(null);

    if (phone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (step === 'DETAILS' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (step === 'DETAILS' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await sendOtp(phone, 'REGISTER');
      setInfo(res.message);
      setDevOtp(res.devOtp ?? null);
      setStep('OTP');
      setCooldown(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAndRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        phone,
        email: email.trim() || undefined,
        password,
        otp: otp.trim(),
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
          <h1 className={styles.title}>
            {step === 'DETAILS' ? 'Create Account' : 'Verify Mobile OTP'}
          </h1>
          <p className={styles.subtitle}>
            {step === 'DETAILS'
              ? 'Register with your mobile number to shop and pay securely'
              : `Enter the 6-digit code sent to +91 ${phone}`}
          </p>
        </div>

        {fromCheckout && step === 'DETAILS' && (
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

        {info && (
          <div className={styles.successBanner} role="status">
            <CheckCircle2 size={16} />
            <span>{info}</span>
          </div>
        )}

        {devOtp && step === 'OTP' && (
          <div className={styles.devOtpBox}>
            Dev Mode OTP: <strong>{devOtp}</strong> (visible only when OTP_MOCK=true)
          </div>
        )}

        {step === 'DETAILS' ? (
          <form className={styles.form} onSubmit={(e) => void handleSendOtp(e)}>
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
                  <span>Sending OTP…</span>
                </>
              ) : (
                <span>Send Verification OTP</span>
              )}
            </button>
          </form>
        ) : (
          <form className={styles.form} onSubmit={(e) => void handleVerifyAndRegister(e)}>
            <div className={styles.field}>
              <label htmlFor="reg-otp" className={styles.label}>
                6-Digit OTP
              </label>
              <input
                id="reg-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="••••••"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={`${styles.input} ${styles.otpInput}`}
                autoFocus
              />
            </div>

            <div className={styles.resendRow}>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => {
                  setStep('DETAILS');
                  setOtp('');
                  setDevOtp(null);
                  setError(null);
                  setInfo(null);
                }}
              >
                ← Change mobile number
              </button>
              <button
                type="button"
                className={styles.linkBtn}
                disabled={cooldown > 0 || submitting}
                onClick={() => void handleSendOtp()}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={submitting || otp.length !== 6}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className={styles.spin} />
                  <span>Verifying…</span>
                </>
              ) : (
                <span>Verify OTP &amp; Create Account</span>
              )}
            </button>
          </form>
        )}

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
