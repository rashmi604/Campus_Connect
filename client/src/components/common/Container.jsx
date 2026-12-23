import { cn } from '../../utils/cn';

const SIZE_CLASSES = {
  narrow: 'max-w-4xl',
  default: 'max-w-6xl',
  wide: 'max-w-7xl',
};

export function Container({ children, size = 'wide', className = '' }) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-5 sm:px-6 lg:px-8',
        SIZE_CLASSES[size] || SIZE_CLASSES.wide,
        className,
      )}
    >
      {children}
    </div>
  );
}
