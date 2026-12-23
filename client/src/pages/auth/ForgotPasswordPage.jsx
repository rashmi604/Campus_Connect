import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { InputField } from '../../components/auth/InputField';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { validateEmail } from '../../utils/authValidation';

export function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      await forgotPassword(email.trim().toLowerCase());
      setSubmitted(true);
    } catch (err) {
      setServerError(err.message || 'Unable to process your request right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address and we will send password reset instructions if an active account exists."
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
      {submitted ? (
        <div
          role="status"
          className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-emerald-950"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Check your email</h2>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900/90">
                If an active account matches that email address, password reset instructions have
                been dispatched. In local development without SMTP configured, check the backend
                server console for the reset link.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSubmitted(false);
              setEmail('');
            }}
          >
            Send another request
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

          <InputField
            id="forgot-email"
            name="email"
            type="email"
            label="Email address"
            placeholder="you@college.edu"
            autoComplete="email"
            icon={Mail}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError('');
              if (serverError) setServerError('');
            }}
            error={error}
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
            {isSubmitting ? 'Sending instructions...' : 'Send Reset Instructions'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
