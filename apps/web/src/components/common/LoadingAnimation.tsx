import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

type LoadingAnimationCircleProps = {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const SIZE_MAP = {
  sm: {
    size: 'w-9 h-9',
    thickness: 'calc(100% - 6.75px)',
  },
  md: {
    size: 'w-14 h-14',
    thickness: 'calc(100% - 9px)',
  },
  lg: {
    size: 'w-20 h-20',
    thickness: 'calc(100% - 12px)',
  },
};

export function LoadingAnimationCircle({
  size = 'md',
  className,
}: LoadingAnimationCircleProps) {
  const { size: sizeClasses, thickness } = SIZE_MAP[size];

  return (
    <div role="status" aria-label="Loading..." className="flex items-center justify-center">
      <div
        className={twMerge(
          clsx(
            'rounded-full animate-loading-spinner flex',
            sizeClasses,
            className,
          ),
        )}
        style={{
          background: 'conic-gradient(#0000 10%, #1da4de)',
          mask: `radial-gradient(farthest-side, #0000 ${thickness}, #000 0)`,
        }}
      />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
