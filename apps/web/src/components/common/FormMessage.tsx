import { cn } from '@/lib/utils/cn';

const FormMessage = ({
  children,
  className,
  type = 'error',
  id,
}: {
  children?: React.ReactNode;
  className?: string;
  type?: 'error' | 'success';
  id?: string;
}) => {
  const color = type == 'error' ? 'text-sp-red-400' : 'text-sp-green-400';
  return (
    <p
      id={id}
      role={type === 'error' ? 'alert' : undefined}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={cn(color, className)}
    >
      {children}
    </p>
  );
};

export default FormMessage;
