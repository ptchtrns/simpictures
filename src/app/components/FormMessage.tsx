export default function FormMessage({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <p aria-live="polite" className={`text-red ${className}`}>
      {children}
    </p>
  );
}
