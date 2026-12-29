export function UnreadBadge({ count = 0 }) {
  if (!count || count <= 0) return null;
  const label = count > 99 ? '99+' : String(count);

  return (
    <span
      aria-label={`${count} unread notifications`}
      className="inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-rose-600 px-1 py-0.5 text-[10px] leading-none font-bold text-white shadow-xs"
    >
      {label}
    </span>
  );
}
