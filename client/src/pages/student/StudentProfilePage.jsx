import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Save,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { ProfileHeader } from '../../components/profile/ProfileHeader';
import { ProfileImageUpload } from '../../components/profile/ProfileImageUpload';
import { ProfileInformationForm } from '../../components/profile/ProfileInformationForm';
import { SkillsInput } from '../../components/profile/SkillsInput';
import { InterestsInput } from '../../components/profile/InterestsInput';
import { SocialLinksForm } from '../../components/profile/SocialLinksForm';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import { useStudentProfile } from '../../hooks/useStudentProfile';
import { validateStudentProfileForm } from '../../utils/studentValidation';

const toFormValues = (profile) => ({
  fullName: profile?.fullName || '',
  college: profile?.college || '',
  course: profile?.course || '',
  yearOfStudy: profile?.yearOfStudy || '',
  bio: profile?.bio || '',
  skills: Array.isArray(profile?.skills) ? profile.skills : [],
  interests: Array.isArray(profile?.interests) ? profile.interests : [],
  linkedinUrl: profile?.linkedinUrl || '',
  githubUrl: profile?.githubUrl || '',
  portfolioUrl: profile?.portfolioUrl || '',
});

const serializeValues = (values) =>
  JSON.stringify({
    fullName: (values.fullName || '').trim(),
    college: (values.college || '').trim(),
    course: (values.course || '').trim(),
    yearOfStudy: values.yearOfStudy || '',
    bio: (values.bio || '').trim(),
    skills: values.skills || [],
    interests: values.interests || [],
    linkedinUrl: (values.linkedinUrl || '').trim(),
    githubUrl: (values.githubUrl || '').trim(),
    portfolioUrl: (values.portfolioUrl || '').trim(),
  });

export function StudentProfilePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    profile,
    profileCompletion,
    isLoading,
    error,
    refresh,
    updateProfile,
    uploadAvatar,
    deleteAvatar,
  } = useStudentProfile();

  const [isEditing, setIsEditing] = useState(() => searchParams.get('edit') === 'true');
  const [values, setValues] = useState(() => toFormValues(null));
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  useEffect(() => {
    if (profile) {
      setValues(toFormValues(profile));
    }
  }, [profile]);

  const isDirty = useMemo(() => {
    if (!profile) return false;
    return serializeValues(values) !== serializeValues(toFormValues(profile));
  }, [profile, values]);

  useEffect(() => {
    if (!isEditing || !isDirty) {
      return undefined;
    }

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isEditing, isDirty]);

  const clearEditParam = () => {
    if (searchParams.has('edit')) {
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      setSearchParams(next, { replace: true });
    }
  };

  const resetFormToSaved = () => {
    setValues(toFormValues(profile));
    setErrors({});
    setSaveError('');
    setShowDiscardConfirm(false);
    setIsEditing(false);
    clearEditParam();
  };

  const handleToggleEdit = () => {
    setSaveSuccess('');
    setSaveError('');

    if (!isEditing) {
      setIsEditing(true);
      return;
    }

    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }

    resetFormToSaved();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (saveError) setSaveError('');
    if (saveSuccess) setSaveSuccess('');
  };

  const handleTagsChange = (fieldName, nextTags) => {
    setValues((prev) => ({ ...prev, [fieldName]: nextTags }));
    if (saveError) setSaveError('');
    if (saveSuccess) setSaveSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaveSuccess('');
    setSaveError('');

    const validationErrors = validateStudentProfileForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSaveError('Please fix the highlighted fields before saving.');
      return;
    }

    setIsSaving(true);

    try {
      await updateProfile({
        fullName: values.fullName.trim(),
        college: values.college.trim(),
        course: values.course.trim(),
        yearOfStudy: values.yearOfStudy,
        bio: values.bio.trim(),
        skills: values.skills,
        interests: values.interests,
        linkedinUrl: values.linkedinUrl.trim(),
        githubUrl: values.githubUrl.trim(),
        portfolioUrl: values.portfolioUrl.trim(),
      });
      setErrors({});
      setShowDiscardConfirm(false);
      setIsEditing(false);
      clearEditParam();
      setSaveSuccess('Your profile changes have been saved.');
    } catch (err) {
      if (Array.isArray(err.details)) {
        const mapped = {};
        err.details.forEach((detail) => {
          if (detail.field && detail.message) {
            mapped[detail.field] = detail.message;
          }
        });
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
      }
      setSaveError(err.message || 'Unable to save profile changes right now.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Update your academic details, skills, interests, avatar, and links"
    >
      {isLoading ? (
        <LoadingState
          label="Loading your student profile..."
          description="Fetching your saved profile fields"
        />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Could not load profile</h2>
              <p className="mt-1 text-xs text-rose-800">{error}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" iconLeft={RefreshCw} onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <ProfileHeader
            profile={profile}
            completionPercentage={profileCompletion?.completionPercentage ?? 0}
            isEditing={isEditing}
            onToggleEdit={handleToggleEdit}
          />

          {saveSuccess && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{saveError}</span>
            </div>
          )}

          {showDiscardConfirm && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">You have unsaved changes</p>
                  <p className="text-xs text-amber-800">
                    Discarding will revert your profile form back to the last saved version.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="secondary" size="sm" onClick={() => setShowDiscardConfirm(false)}>
                  Keep Editing
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetFormToSaved}
                  className="border-amber-300 text-amber-900 hover:bg-amber-100"
                >
                  Discard Changes
                </Button>
              </div>
            </div>
          )}

          <ProfileImageUpload
            profile={profile}
            onUpload={uploadAvatar}
            onDelete={deleteAvatar}
          />

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <ProfileInformationForm
              values={values}
              email={profile?.email}
              errors={errors}
              onChange={handleChange}
              disabled={!isEditing || isSaving}
            />

            <section
              aria-labelledby="skills-interests-heading"
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2
                  id="skills-interests-heading"
                  className="text-base font-bold tracking-[-0.02em] text-navy-900"
                >
                  Skills &amp; Interests
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Highlight technical strengths and areas you want to explore on campus.
                </p>
              </div>

              <div className="mt-5 grid gap-6 lg:grid-cols-2">
                <SkillsInput
                  values={values.skills}
                  onChange={(next) => handleTagsChange('skills', next)}
                  disabled={!isEditing || isSaving}
                />
                <InterestsInput
                  values={values.interests}
                  onChange={(next) => handleTagsChange('interests', next)}
                  disabled={!isEditing || isSaving}
                />
              </div>
            </section>

            <SocialLinksForm
              values={values}
              errors={errors}
              onChange={handleChange}
              disabled={!isEditing || isSaving}
            />

            {isEditing && (
              <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-[var(--shadow-card-hover)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-slate-500">
                  {isDirty
                    ? 'You have unsaved changes ready to save.'
                    : 'No unsaved changes yet.'}
                </p>
                <div className="flex gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isSaving}
                    onClick={handleToggleEdit}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSaving}
                    iconLeft={isSaving ? Loader2 : Save}
                    className={isSaving ? '[&_svg]:animate-spin' : ''}
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            )}
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
