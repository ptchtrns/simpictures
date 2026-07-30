import { HTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/utils/cn';

interface BlockElementProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  bgVariant?: 'default' | 'alternative' | 'none' | 'overlay' | 'glass';
  bordered?: boolean;
}

const BlockElement = ({
  children,
  className,
  bgVariant = 'default',
  bordered = true,
  ...rest
}: BlockElementProps) => {
  const backgroundClasses = {
    default: 'bg-white dark:bg-sp-gray-700',
    alternative: 'bg-sp-gray-100 dark:bg-sp-gray-800',
    none: '',
    overlay: 'bg-white/85 dark:bg-black/80 backdrop-blur-lg',
    glass: 'backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92',
  };

  return (
    <div
      className={cn(
        'rounded-xl overflow-visible outline-hidden',
        backgroundClasses[bgVariant],
        bordered && 'border border-sp-gray-200 dark:border-sp-gray-600',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

export default BlockElement;
