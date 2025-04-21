const PaginationDots = ({
  total,
  activeIndex,
  onDotClick,
}: {
    total: number;
    activeIndex: number;
    onDotClick: (index: number) => void;
  }) => {
  return (
    <div className="flex justify-center mt-4">
      {Array.from({ length: total }).map((_, index) => (
        <button
          key={`dot-${index}`}
          className={`size-2 mx-0.5 rounded-full ${
            index === activeIndex
              ? "bg-bmain"
              : "border border-bw0 dark:border-bw4"
          }`}
          onClick={() => onDotClick(index)}
        />
      ))}
    </div>
  );
};

export default PaginationDots;