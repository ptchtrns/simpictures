export const VerticalUserCardSkelethon = ({
  className,
}: {
  className?: string;
}) => {
  return (
    <div
      className={`block-element with-border p-6 flex flex-col gap-4 md:gap-6 items-left h-[320px] background-color-secondary animate-pulse ${className}`}
    ></div>
  );
};

export const HorizontalUserCardSkelethon = ({
  className,
}: {
  className?: string;
}) => {
  return (
    <div
      className={`block-element with-border p-6 flex gap-6 items-center background-color-secondary animate-pulse h-48 ${className}`}
    ></div>
  );
};
