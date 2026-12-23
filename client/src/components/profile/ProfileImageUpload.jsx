import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ImageUp, Loader2, Trash2 } from 'lucide-react';
import { Button } from '../common/Button';
import { getInitials, validateAvatarFile } from '../../utils/studentValidation';

export function ProfileImageUpload({
  profile,
  onUpload,
  onDelete,
}) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearPreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
    setSelectedFile(null);
    setProgress(0);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setFeedback('');
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setError(validationError);
      clearPreview();
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setError('');
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setProgress(0);
    setError('');
    setFeedback('');

    try {
      await onUpload(selectedFile, (pct) => setProgress(pct));
      clearPreview();
      setFeedback('Profile picture uploaded successfully.');
    } catch (err) {
      setError(err.message || 'Unable to upload profile picture.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setError('');
    setFeedback('');
    try {
      await onDelete();
      clearPreview();
      setFeedback('Profile picture removed.');
    } catch (err) {
      setError(err.message || 'Unable to remove profile picture.');
    } finally {
      setIsDeleting(false);
    }
  };

  const displayedImage = previewUrl || profile?.profileImage || '';
  const initials = getInitials(profile?.fullName);

  return (
    <section
      aria-labelledby="profile-image-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2
          id="profile-image-heading"
          className="text-base font-bold tracking-[-0.02em] text-navy-900"
        >
          Profile Picture
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          JPEG, PNG, or WebP up to 5 MB. Images are validated server-side and optimized via
          Cloudinary.
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
        {displayedImage ? (
          <img
            src={displayedImage}
            alt={selectedFile ? 'Selected avatar preview' : profile?.fullName || 'Profile avatar'}
            className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-2 ring-indigo-100"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-600 to-violet-600 font-[var(--font-display)] text-2xl font-bold text-white shadow-[var(--shadow-brand)]">
            {initials}
          </div>
        )}

        <div className="flex-1 space-y-3">
          <input
            ref={inputRef}
            id="avatar-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={isUploading || isDeleting}
            aria-label="Choose profile picture"
            className="sr-only"
          />

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              iconLeft={ImageUp}
              disabled={isUploading || isDeleting}
              onClick={() => inputRef.current?.click()}
            >
              {profile?.profileImage || selectedFile ? 'Choose New Image' : 'Upload Image'}
            </Button>

            {selectedFile && (
              <>
                <Button
                  type="button"
                  size="sm"
                  iconLeft={isUploading ? Loader2 : ImageUp}
                  disabled={isUploading || isDeleting}
                  onClick={handleUpload}
                  className={isUploading ? '[&_svg]:animate-spin' : ''}
                >
                  {isUploading ? `Uploading ${progress}%...` : 'Save Image'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isUploading}
                  onClick={clearPreview}
                >
                  Cancel
                </Button>
              </>
            )}

            {profile?.profileImage && !selectedFile && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                iconLeft={isDeleting ? Loader2 : Trash2}
                disabled={isUploading || isDeleting}
                onClick={handleDelete}
                className="border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                {isDeleting ? 'Removing...' : 'Remove'}
              </Button>
            )}
          </div>

          {selectedFile && !isUploading && (
            <p className="text-xs text-slate-500">
              Preview ready: <span className="font-medium text-navy-900">{selectedFile.name}</span>{' '}
              ({(selectedFile.size / 1024).toFixed(1)} KB)
            </p>
          )}

          {isUploading && (
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[11px] font-medium text-indigo-700">Uploading... {progress}%</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
