import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '../common/Button';

export function ConfirmationModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter a concise reason for the audit log...',
  isLoading = false,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!open) {
      setReason('');
      return undefined;
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {requireReason && (
          <div className="mt-4">
            <label className="text-xs font-semibold text-slate-700">{reasonLabel}</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-indigo-400 focus:outline-none"
            />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant={confirmVariant === 'danger' ? 'secondary' : 'primary'}
            size="sm"
            disabled={isLoading || (requireReason && reason.trim().length < 4)}
            onClick={() => onConfirm(reason.trim())}
            className={
              confirmVariant === 'danger'
                ? 'border-rose-200 bg-rose-600 text-white hover:bg-rose-700'
                : ''
            }
          >
            {isLoading ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
