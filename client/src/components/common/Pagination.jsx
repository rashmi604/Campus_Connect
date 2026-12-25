import { Button } from './Button';

export function Pagination({
  page,
  totalPages,
  total = null,
  itemLabel = 'results',
  onPageChange,
}) {
  if (!totalPages || totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-5 text-xs text-slate-600"
    >
      <span>
        Page {page} of {totalPages}
        {typeof total === 'number' ? ` (${total} ${itemLabel})` : ''}
      </span>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
