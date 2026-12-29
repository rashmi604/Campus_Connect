import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { InputField } from '../../components/auth/InputField';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { validateLoginForm } from '../../utils/authValidation';

const getSafeRedirectPath = (location, role) => {
  const candidate = location.state?.from?.pathname;
  if (typeof candidate === 'string' && candidate.startsWith('/') && !candidate.startsWith('//')) {
    return candidate;
  }
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'organizer') return '/organizer/dashboard';
  if (role === 'student') return '/dashboard';
  return '/account';
};

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    const validationErrors = validateLoginForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      const data = await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      navigate(getSafeRedirectPath(location, data?.user?.role), { replace: true });
    } catch (error) {
      setServerError(error.message || 'Unable to sign in right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in with your CampusConnect account to access your profile and session."
      footer={
        <>
          New to CampusConnect?{' '}
          <Link
            to="/register"
            className="font-semibold text-indigo-700 transition-colors hover:text-indigo-900"
          >
            Create a student account
          </Link>
        </>
      }
    >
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
          id="login-email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@college.edu"
          autoComplete="email"
          icon={Mail}
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          required
          disabled={isSubmitting}
        />

        <div className="space-y-1.5">
          <PasswordInput
            id="login-password"
            name="password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            required
            disabled={isSubmitting}
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-indigo-700 transition-colors hover:text-indigo-900"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
          <span>
            Sessions remain active across page refreshes for up to 7 days using rotating HTTP-only
            cookies.
          </span>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          iconRight={isSubmitting ? Loader2 : ArrowRight}
          className={`w-full ${isSubmitting ? '[&_svg]:animate-spin' : ''}`}
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>
    </AuthLayout>
  );
}
