import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { validateResetPasswordForm } from '../../utils/authValidation';

export function ResetPasswordPage() {
  const { token = '' } = useParams();
  const { resetPassword } = useAuth();

  const [values, setValues] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const isTokenMissing = !token || token.trim().length < 20;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isTokenMissing) {
      setServerError('This password reset link is invalid or incomplete.');
      return;
    }

    const validationErrors = validateResetPasswordForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      await resetPassword(token, values);
      setIsSuccess(true);
    } catch (error) {
      setServerError(
        error.message || 'This password reset link is invalid or has expired.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong new password. All existing active sessions will be signed out after resetting."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 transition-colors hover:text-indigo-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to login</span>
        </Link>
      }
    >
      {isSuccess ? (
        <div
          role="status"
          className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-emerald-950"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Password updated</h2>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900/90">
                Your password has been reset successfully and previous sessions have been revoked.
                You can now sign in with your new password.
              </p>
            </div>
          </div>
          <Button to="/login" size="sm" iconRight={ArrowRight}>
            Go to Login
          </Button>
        </div>
      ) : isTokenMissing ? (
        <div
          role="alert"
          className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Invalid reset link</h2>
              <p className="mt-1 text-xs leading-relaxed">
                This password reset link is malformed or missing its verification token. Request a
                new link to continue.
              </p>
            </div>
          </div>
          <Button to="/forgot-password" variant="secondary" size="sm">
            Request new reset link
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <PasswordInput
            id="reset-password"
            name="password"
            label="New password"
            placeholder="Min. 8 characters"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            showStrength
            required
            disabled={isSubmitting}
          />

          <PasswordInput
            id="reset-confirmPassword"
            name="confirmPassword"
            label="Confirm new password"
            placeholder="Repeat new password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            required
            disabled={isSubmitting}
          />

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            iconRight={isSubmitting ? Loader2 : ArrowRight}
            className={`w-full ${isSubmitting ? '[&_svg]:animate-spin' : ''}`}
          >
            {isSubmitting ? 'Resetting password...' : 'Reset Password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
