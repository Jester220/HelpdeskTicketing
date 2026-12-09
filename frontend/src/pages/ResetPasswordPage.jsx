import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { resetPassword, validateResetToken } from '../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [tokenState, setTokenState] = useState(tokenFromUrl ? 'checking' : 'missing');
  const [tokenMessage, setTokenMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [doneMessage, setDoneMessage] = useState('');

  useEffect(() => {
    if (!tokenFromUrl) {
      setTokenState('missing');
      setTokenMessage('No reset token was provided in the link.');
      return;
    }

    let cancelled = false;
    setTokenState('checking');
    validateResetToken(tokenFromUrl)
      .then((res) => {
        if (cancelled) return;
        if (res.ok && res.data?.valid) {
          setTokenState('valid');
          setTokenMessage('');
        } else {
          setTokenState('invalid');
          setTokenMessage(
            res.data?.message || 'This reset link is invalid, expired, or has already been used.'
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTokenState('invalid');
          setTokenMessage('Could not verify reset token with the backend server.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tokenFromUrl]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await resetPassword({
        token: tokenFromUrl,
        password,
      });

      if (response.ok) {
        setDoneMessage(
          response.data?.message ||
            'Password updated successfully. All previous sessions have been invalidated.'
        );
        return;
      }

      setError(response.data?.message || 'Unable to reset password.');
    } catch {
      setError('Cannot reach the backend server. Ensure the API is running.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password to complete recovery and sign out older sessions."
    >
      {tokenState === 'checking' && (
        <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Validating single-use reset token...</span>
        </div>
      )}

      {(tokenState === 'missing' || tokenState === 'invalid') && !doneMessage && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-relaxed text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Reset link unavailable</p>
              <p className="mt-0.5">{tokenMessage}</p>
            </div>
          </div>

          <Link
            to="/forgot-password"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <KeyRound className="h-4 w-4" />
            <span>Request a new reset link</span>
          </Link>
        </div>
      )}

      {doneMessage && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs leading-relaxed text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">Password updated</p>
              <p className="mt-0.5">{doneMessage}</p>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <span>Continue to Sign In</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {tokenState === 'valid' && !doneMessage && (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="reset-password" className="block text-xs font-medium text-slate-700">
              New password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="block text-xs font-medium text-slate-700"
            >
              Confirm new password
            </label>
            <input
              id="reset-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            <span>{submitting ? 'Updating password...' : 'Reset Password'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
