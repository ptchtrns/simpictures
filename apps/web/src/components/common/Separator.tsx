import { cn } from '@/lib/utils/cn';

const Separator = ({ className }: { className?: string }) => {
  return (
    <hr
      className={cn(
        'border-t border-sp-gray-200 dark:border-sp-gray-600',
        className,
      )}
    />
  );
};

export default Separator;
