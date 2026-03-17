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
    <div className="flex justify-center">
      {Array.from({ length: total }).map((_, index) => (
        <button
          key={`dot-${index}`}
          className="w-4 h-4 flex items-center justify-center group"
          onClick={() => onDotClick(index)}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              index === activeIndex
                ? 'bg-sp-blue-400'
                : 'bg-sp-gray-300 group-hover:bg-sp-gray-400 dark:bg-sp-gray-500 dark:group-hover:bw-3'
            }`}
          />
        </button>
      ))}
    </div>
  );
};

export default PaginationDots;
