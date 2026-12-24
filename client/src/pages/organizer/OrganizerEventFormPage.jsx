import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  ImageUp,
  Loader2,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { InputField } from '../../components/auth/InputField';
import { TagInput } from '../../components/profile/TagInput';
import { EventCard } from '../../components/events/EventCard';
import { LoadingState } from '../../components/common/LoadingState';
import { Button } from '../../components/common/Button';
import {
  createEventRequest,
  deleteEventBannerRequest,
  getEventDetailsRequest,
  publishEventRequest,
  updateEventRequest,
  uploadEventBannerRequest,
} from '../../services/eventService';
import {
  EVENT_CATEGORIES,
  EVENT_MODES,
  toDateTimeLocalValue,
  validateBannerFile,
  validateEventForm,
} from '../../utils/eventConstants';

const EMPTY_FORM = {
  title: '',
  shortDescription: '',
  description: '',
  category: 'Technical',
  venue: '',
  eventMode: 'Offline',
  onlineMeetingUrl: '',
  startDate: '',
  endDate: '',
  registrationDeadline: '',
  capacity: '100',
  requirements: '',
  eligibility: 'Open to all students',
  contactEmail: '',
  tags: [],
};

export function OrganizerEventFormPage() {
  const { eventId } = useParams();
  const isEditMode = Boolean(eventId);
  const navigate = useNavigate();
  const bannerInputRef = useRef(null);

  const [values, setValues] = useState(EMPTY_FORM);
  const [status, setStatus] = useState('Draft');
  const [bannerUrl, setBannerUrl] = useState('');
  const [registeredCount, setRegisteredCount] = useState(0);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isEditMode) return undefined;
    const controller = new AbortController();
    setIsLoading(true);

    getEventDetailsRequest(eventId, controller.signal)
      .then((data) => {
        const ev = data.event;
        setValues({
          title: ev.title || '',
          shortDescription: ev.shortDescription || '',
          description: ev.description || '',
          category: ev.category || 'Technical',
          venue: ev.venue || '',
          eventMode: ev.eventMode || 'Offline',
          onlineMeetingUrl: ev.onlineMeetingUrl || '',
          startDate: toDateTimeLocalValue(ev.startDate),
          endDate: toDateTimeLocalValue(ev.endDate),
          registrationDeadline: toDateTimeLocalValue(ev.registrationDeadline),
          capacity: String(ev.capacity || 100),
          requirements: ev.requirements || '',
          eligibility: ev.eligibility || 'Open to all students',
          contactEmail: ev.contactEmail || '',
          tags: Array.isArray(ev.tags) ? ev.tags : [],
        });
        setStatus(ev.status || 'Draft');
        setBannerUrl(ev.bannerImage || '');
        setRegisteredCount(ev.registeredCount || 0);
      })
      .catch((err) => {
        if (err.code !== 'CANCELLED') {
          setErrorMessage(err.message || 'Unable to load event details.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [eventId, isEditMode]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (errorMessage) setErrorMessage('');
    if (feedback) setFeedback('');
  };

  const buildPayload = () => ({
    title: values.title.trim(),
    shortDescription: values.shortDescription.trim(),
    description: values.description.trim(),
    category: values.category,
    venue: values.venue.trim(),
    eventMode: values.eventMode,
    onlineMeetingUrl: values.onlineMeetingUrl.trim(),
    startDate: new Date(values.startDate).toISOString(),
    endDate: new Date(values.endDate).toISOString(),
    registrationDeadline: new Date(values.registrationDeadline).toISOString(),
    capacity: Number(values.capacity),
    requirements: values.requirements.trim(),
    eligibility: values.eligibility.trim() || 'Open to all students',
    contactEmail: values.contactEmail.trim(),
    tags: values.tags,
  });

  const handleSave = async (shouldPublish = false) => {
    const validationErrors = validateEventForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setErrorMessage('Please fix the highlighted fields before continuing.');
      return;
    }

    setIsSaving(true);
    setErrorMessage('');
    setFeedback('');

    try {
      const payload = buildPayload();
      let savedEvent;
      if (isEditMode) {
        savedEvent = (await updateEventRequest(eventId, payload)).event;
      } else {
        savedEvent = (await createEventRequest(payload)).event;
      }

      if (shouldPublish && savedEvent.status === 'Draft') {
        savedEvent = (await publishEventRequest(savedEvent.id)).event;
        setStatus('Published');
        setFeedback('Event saved and published successfully!');
      } else {
        setFeedback(isEditMode ? 'Event updated successfully.' : 'Event draft saved.');
      }

      if (!isEditMode) {
        navigate(`/organizer/events/${savedEvent.id}/edit`, { replace: true });
      }
    } catch (err) {
      if (Array.isArray(err.details)) {
        const mapped = {};
        err.details.forEach((d) => {
          if (d.field && d.message) mapped[d.field] = d.message;
        });
        if (Object.keys(mapped).length) setErrors((prev) => ({ ...prev, ...mapped }));
      }
      setErrorMessage(err.message || 'Unable to save event.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleBannerUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !isEditMode) return;

    const validationError = validateBannerFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsUploadingBanner(true);
    setErrorMessage('');
    setFeedback('');
    try {
      const data = await uploadEventBannerRequest(eventId, file);
      setBannerUrl(data.event.bannerImage || '');
      setFeedback('Event banner uploaded successfully.');
    } catch (err) {
      setErrorMessage(err.message || 'Unable to upload banner image.');
    } finally {
      setIsUploadingBanner(false);
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    }
  };

  const handleBannerDelete = async () => {
    if (!isEditMode || !bannerUrl) return;
    setIsUploadingBanner(true);
    try {
      await deleteEventBannerRequest(eventId);
      setBannerUrl('');
      setFeedback('Event banner removed.');
    } catch (err) {
      setErrorMessage(err.message || 'Unable to remove banner.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const previewEvent = {
    id: eventId || 'preview',
    slug: 'preview',
    title: values.title || 'Untitled Campus Event',
    shortDescription: values.shortDescription || values.description.slice(0, 140) || 'Preview description.',
    category: values.category,
    bannerImage: bannerUrl || null,
    venue: values.venue,
    eventMode: values.eventMode,
    startDate: values.startDate || new Date().toISOString(),
    registrationDeadline: values.registrationDeadline || new Date().toISOString(),
    capacity: Number(values.capacity) || 100,
    registeredCount,
    remainingSeats: Math.max(0, (Number(values.capacity) || 100) - registeredCount),
    isRegistrationOpen: status === 'Published',
    status,
  };

  return (
    <DashboardLayout
      title={isEditMode ? 'Edit Event' : 'Create Event'}
      subtitle={isEditMode ? `Status: ${status}` : 'Save as Draft or publish directly to students'}
    >
      {isLoading ? (
        <LoadingState label="Loading event form..." />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" size="sm" onClick={() => navigate('/organizer/events')}>
              Back to My Events
            </Button>
            <Button
              variant="outline"
              size="sm"
              iconLeft={Eye}
              onClick={() => setShowPreview((prev) => !prev)}
            >
              {showPreview ? 'Hide Preview' : 'Preview Card'}
            </Button>
          </div>

          {feedback && (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}

          {errorMessage && (
            <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {showPreview && (
            <div className="mx-auto max-w-sm">
              <p className="mb-2 text-center text-xs font-semibold text-slate-500 uppercase">
                Live Discovery Card Preview
              </p>
              <EventCard event={previewEvent} />
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSave(false);
            }}
            noValidate
            className="space-y-6"
          >
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-navy-900">
                1. Basic Information &amp; Description
              </h2>
              <div className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <InputField
                    id="event-title"
                    name="title"
                    label="Event title"
                    placeholder="Autumn Campus Hackathon 2026"
                    value={values.title}
                    onChange={handleChange}
                    error={errors.title}
                    required
                    className="sm:col-span-2"
                  />
                  <InputField
                    id="event-category"
                    name="category"
                    label="Category"
                    options={EVENT_CATEGORIES}
                    value={values.category}
                    onChange={handleChange}
                    error={errors.category}
                    required
                  />
                </div>
                <InputField
                  id="event-shortDescription"
                  name="shortDescription"
                  label="Short summary"
                  placeholder="One-line highlight shown on discovery cards"
                  value={values.shortDescription}
                  onChange={handleChange}
                  error={errors.shortDescription}
                />
                <div className="space-y-1.5">
                  <label htmlFor="event-description" className="block text-sm font-medium text-slate-700">
                    Full description <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="event-description"
                    name="description"
                    rows={5}
                    value={values.description}
                    onChange={handleChange}
                    placeholder="Describe the agenda, speakers, rules, and outcomes..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {errors.description && (
                    <p role="alert" className="text-xs font-medium text-rose-600">{errors.description}</p>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-navy-900">
                2. Schedule &amp; Venue
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <InputField
                  id="event-startDate"
                  name="startDate"
                  type="datetime-local"
                  label="Start date & time"
                  value={values.startDate}
                  onChange={handleChange}
                  error={errors.startDate}
                  required
                />
                <InputField
                  id="event-endDate"
                  name="endDate"
                  type="datetime-local"
                  label="End date & time"
                  value={values.endDate}
                  onChange={handleChange}
                  error={errors.endDate}
                  required
                />
                <InputField
                  id="event-registrationDeadline"
                  name="registrationDeadline"
                  type="datetime-local"
                  label="Registration deadline"
                  value={values.registrationDeadline}
                  onChange={handleChange}
                  error={errors.registrationDeadline}
                  required
                />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <InputField
                  id="event-eventMode"
                  name="eventMode"
                  label="Event mode"
                  options={EVENT_MODES}
                  value={values.eventMode}
                  onChange={handleChange}
                  error={errors.eventMode}
                  required
                />
                <InputField
                  id="event-venue"
                  name="venue"
                  label="Venue / Platform"
                  placeholder="Main Auditorium, Block A"
                  value={values.venue}
                  onChange={handleChange}
                  error={errors.venue}
                />
                <InputField
                  id="event-onlineMeetingUrl"
                  name="onlineMeetingUrl"
                  type="url"
                  label="Online meeting URL"
                  placeholder="https://meet.example.com/room"
                  value={values.onlineMeetingUrl}
                  onChange={handleChange}
                  error={errors.onlineMeetingUrl}
                  hint="Shared only with registered students & organizers."
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-navy-900">
                3. Capacity, Eligibility &amp; Tags
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <InputField
                  id="event-capacity"
                  name="capacity"
                  type="number"
                  label="Seat capacity"
                  value={values.capacity}
                  onChange={handleChange}
                  error={errors.capacity}
                  required
                />
                <InputField
                  id="event-eligibility"
                  name="eligibility"
                  label="Eligibility"
                  placeholder="Open to all students"
                  value={values.eligibility}
                  onChange={handleChange}
                  error={errors.eligibility}
                />
                <InputField
                  id="event-contactEmail"
                  name="contactEmail"
                  type="email"
                  label="Contact email"
                  placeholder="events@college.edu"
                  value={values.contactEmail}
                  onChange={handleChange}
                  error={errors.contactEmail}
                />
              </div>
              <div className="mt-4 space-y-4">
                <InputField
                  id="event-requirements"
                  name="requirements"
                  label="Requirements / What to bring"
                  placeholder="Laptop, student ID card, team size 2–4..."
                  value={values.requirements}
                  onChange={handleChange}
                  error={errors.requirements}
                />
                <TagInput
                  id="event-tags"
                  label="Tags"
                  singularLabel="tag"
                  maxItems={10}
                  placeholder="e.g. WebDev, Beginner Friendly"
                  values={values.tags}
                  onChange={(nextTags) => setValues((prev) => ({ ...prev, tags: nextTags }))}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-navy-900">
                4. Event Banner
              </h2>
              {!isEditMode ? (
                <p className="mt-3 text-xs text-slate-500">
                  Save the event draft first to upload a Cloudinary-optimized 1200×630 banner image.
                </p>
              ) : (
                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                  {bannerUrl ? (
                    <img
                      src={bannerUrl}
                      alt="Event banner"
                      className="h-24 w-44 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div className="flex h-24 w-44 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                      No banner yet
                    </div>
                  )}
                  <div className="space-y-2">
                    <input
                      ref={bannerInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleBannerUpload}
                      className="sr-only"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        iconLeft={isUploadingBanner ? Loader2 : ImageUp}
                        disabled={isUploadingBanner}
                        onClick={() => bannerInputRef.current?.click()}
                      >
                        {bannerUrl ? 'Replace Banner' : 'Upload Banner'}
                      </Button>
                      {bannerUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          iconLeft={Trash2}
                          disabled={isUploadingBanner}
                          onClick={handleBannerDelete}
                          className="border-rose-200 text-rose-700 hover:bg-rose-50"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">JPEG, PNG, or WebP up to 5 MB.</p>
                  </div>
                </div>
              )}
            </section>

            <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-[var(--shadow-card-hover)] backdrop-blur-md">
              <Button
                type="submit"
                variant="secondary"
                disabled={isSaving}
                iconLeft={isSaving ? Loader2 : Save}
                className={isSaving ? '[&_svg]:animate-spin' : ''}
              >
                {isEditMode ? 'Save Changes' : 'Save as Draft'}
              </Button>
              {status === 'Draft' && (
                <Button
                  type="button"
                  disabled={isSaving}
                  iconLeft={Send}
                  onClick={() => handleSave(true)}
                >
                  Save &amp; Publish
                </Button>
              )}
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
