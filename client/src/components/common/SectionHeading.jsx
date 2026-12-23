import { cn } from '../../utils/cn';
import { Badge } from './Badge';

export function SectionHeading({
  eyebrow = '',
  title,
  description = '',
  align = 'center',
  inverted = false,
  className = '',
}) {
  const isCentered = align === 'center';

  return (
    <div
      className={cn(
        isCentered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl text-left',
        className,
      )}
    >
      {eyebrow && (
        <div className={cn('mb-4 flex', isCentered ? 'justify-center' : 'justify-start')}>
          <Badge tone={inverted ? 'dark' : 'brand'}>{eyebrow}</Badge>
        </div>
      )}
      <h2
        className={cn(
          'text-3xl font-bold tracking-[-0.03em] sm:text-4xl lg:leading-[1.15]',
          inverted ? 'text-white' : 'text-navy-900',
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            'mt-4 text-base leading-relaxed sm:text-[1.0625rem]',
            inverted ? 'text-indigo-100/80' : 'text-slate-600',
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
