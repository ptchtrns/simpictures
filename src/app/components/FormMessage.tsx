export default function FormMessage({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <p aria-live="polite" className={`text-sp-red-400 ${className}`}>
      {children}
    </p>
  );
}
