import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  GraduationCap,
  Info,
  Loader2,
  Mail,
  User,
} from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { InputField } from '../../components/auth/InputField';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import {
  validateRegisterForm,
  YEAR_OF_STUDY_OPTIONS,
} from '../../utils/authValidation';

const INITIAL_VALUES = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  college: '',
  course: '',
  yearOfStudy: '',
  acceptedTerms: false,
};

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;
    setValues((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      await register({
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        confirmPassword: values.confirmPassword,
        college: values.college.trim(),
        course: values.course.trim(),
        yearOfStudy: values.yearOfStudy,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      if (Array.isArray(error.details)) {
        const fieldErrors = {};
        error.details.forEach((detail) => {
          if (detail.field && detail.message) {
            fieldErrors[detail.field] = detail.message;
          }
        });
        if (Object.keys(fieldErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...fieldErrors }));
        }
      }
      setServerError(error.message || 'Unable to create your account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      wide
      title="Create your student account"
      subtitle="Join CampusConnect with your academic details to get started."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-700 transition-colors hover:text-indigo-900"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="space-y-4">
          <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
            1. Account Credentials
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="register-fullName"
              name="fullName"
              label="Full name"
              placeholder="Aarav Sharma"
              autoComplete="name"
              icon={User}
              value={values.fullName}
              onChange={handleChange}
              error={errors.fullName}
              required
              disabled={isSubmitting}
            />

            <InputField
              id="register-email"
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordInput
              id="register-password"
              name="password"
              label="Password"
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
              id="register-confirmPassword"
              name="confirmPassword"
              label="Confirm password"
              placeholder="Repeat password"
              autoComplete="new-password"
              value={values.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
              required
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-100 pt-5">
          <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
            2. Academic Details
          </p>

          <InputField
            id="register-college"
            name="college"
            label="College / University"
            placeholder="National Institute of Technology"
            icon={Building2}
            value={values.college}
            onChange={handleChange}
            error={errors.college}
            required
            disabled={isSubmitting}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="register-course"
              name="course"
              label="Course / Program"
              placeholder="B.Tech Computer Science"
              icon={BookOpen}
              value={values.course}
              onChange={handleChange}
              error={errors.course}
              required
              disabled={isSubmitting}
            />

            <InputField
              id="register-yearOfStudy"
              name="yearOfStudy"
              label="Year of study"
              placeholder="Select year"
              icon={GraduationCap}
              options={YEAR_OF_STUDY_OPTIONS}
              value={values.yearOfStudy}
              onChange={handleChange}
              error={errors.yearOfStudy}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-indigo-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span>
              Public registrations are automatically assigned the <strong>Student</strong> role.
              Organizer and Admin roles are provisioned securely by administrators.
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-600">
            <input
              id="register-acceptedTerms"
              name="acceptedTerms"
              type="checkbox"
              checked={values.acceptedTerms}
              onChange={handleChange}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.acceptedTerms)}
              aria-describedby={errors.acceptedTerms ? 'register-terms-error' : undefined}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              I confirm that my details are accurate and acknowledge the CampusConnect platform
              terms and acceptable use guidelines.
            </span>
          </label>
          {errors.acceptedTerms && (
            <p id="register-terms-error" role="alert" className="text-xs font-medium text-rose-600">
              {errors.acceptedTerms}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          iconRight={isSubmitting ? Loader2 : ArrowRight}
          className={`w-full ${isSubmitting ? '[&_svg]:animate-spin' : ''}`}
        >
          {isSubmitting ? 'Creating account...' : 'Create Student Account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
