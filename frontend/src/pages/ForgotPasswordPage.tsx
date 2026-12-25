import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import styles from './AuthPages.module.css';

function sanitizeRedirect(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
}

export function ForgotPasswordPage() {
  const { sendOtp, resetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const redirectTo = sanitizeRedirect(searchParams.get('redirect'));

  const [step, setStep] = useState<'PHONE' | 'RESET' | 'DONE'>('PHONE');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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
    setMessage(null);

    if (phone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await sendOtp(phone, 'RESET_PASSWORD');
      setMessage(res.message);
      setDevOtp(res.devOtp ?? null);
      setStep('RESET');
      setCooldown(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await resetPassword({
        phone,
        otp: otp.trim(),
        newPassword,
      });
      setMessage(res.message);
      setStep('DONE');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginHref = `/login${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`;

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.iconCircle} aria-hidden="true">
            <KeyRound size={24} />
          </div>
          <h1 className={styles.title}>Reset Password</h1>
          <p className={styles.subtitle}>
            {step === 'PHONE'
              ? 'Enter your registered mobile number to receive a reset OTP'
              : step === 'RESET'
                ? `Verify OTP sent to +91 ${phone} and set a new password`
                : 'Your password has been updated'}
          </p>
        </div>

        {error && (
          <div className={styles.errorBanner} role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className={styles.successBanner} role="status">
            <CheckCircle2 size={16} />
            <span>{message}</span>
          </div>
        )}

        {devOtp && step === 'RESET' && (
          <div className={styles.devOtpBox}>
            Dev Mode OTP: <strong>{devOtp}</strong> (visible only when OTP_MOCK=true)
          </div>
        )}

        {step === 'PHONE' && (
          <form className={styles.form} onSubmit={(e) => void handleSendOtp(e)}>
            <div className={styles.field}>
              <label htmlFor="fp-phone" className={styles.label}>
                Registered Mobile Number
              </label>
              <div className={styles.phoneWrap}>
                <span className={styles.countryCode}>+91</span>
                <input
                  id="fp-phone"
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

            <button type="submit" className={styles.submitBtn} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className={styles.spin} />
                  <span>Sending OTP…</span>
                </>
              ) : (
                <span>Send Reset OTP</span>
              )}
            </button>
          </form>
        )}

        {step === 'RESET' && (
          <form className={styles.form} onSubmit={(e) => void handleReset(e)}>
            <div className={styles.field}>
              <label htmlFor="fp-otp" className={styles.label}>
                6-Digit OTP
              </label>
              <input
                id="fp-otp"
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

            <div className={styles.field}>
              <label htmlFor="fp-password" className={styles.label}>
                New Password
              </label>
              <input
                id="fp-password"
                type="password"
                required
                minLength={6}
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={styles.input}
                autoComplete="new-password"
              />
            </div>

            <div className={styles.resendRow}>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => {
                  setStep('PHONE');
                  setOtp('');
                  setDevOtp(null);
                }}
              >
                ← Change mobile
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
                  <span>Resetting…</span>
                </>
              ) : (
                <span>Reset Password</span>
              )}
            </button>
          </form>
        )}

        {step === 'DONE' && (
          <Link to={loginHref} className={styles.submitBtn}>
            Continue to Sign In
          </Link>
        )}

        <div className={styles.footer}>
          Remember your password?{' '}
          <Link to={loginHref} className={styles.footerLink}>
            Back to Sign In
          </Link>
        </div>
      </div>
    </section>
  );
}
