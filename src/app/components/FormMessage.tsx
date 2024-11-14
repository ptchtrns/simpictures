export default function FormMessage({
  children,
}: {
  children?: React.ReactNode;
}) {
  return (
    <p aria-live="polite" className="text-red">
      {children}
    </p>
  );
}
