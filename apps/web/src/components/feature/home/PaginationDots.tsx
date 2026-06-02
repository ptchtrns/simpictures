import { useEffect, useRef } from 'react';

const PaginationDots = ({
  total,
  activeIndex,
  onDotClick,
}: {
  total: number;
  activeIndex: number;
  onDotClick: (index: number) => void;
}) => {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (groupRef.current?.contains(document.activeElement)) {
      buttonRefs.current[activeIndex]?.focus();
    }
  }, [activeIndex]);

  return (
    <div
      ref={groupRef}
      className="flex justify-center"
      role="group"
      aria-label="Slide navigation"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onDotClick((activeIndex + 1) % total);
        if (e.key === 'ArrowLeft')
          onDotClick((activeIndex - 1 + total) % total);
      }}
    >
      {Array.from({ length: total }).map((_, index) => (
        <button
          key={`dot-${index}`}
          ref={(el) => {
            buttonRefs.current[index] = el;
          }}
          className="w-4 h-6 flex items-center justify-center group"
          onClick={() => onDotClick(index)}
          aria-label={`Go to slide ${index + 1}`}
          aria-current={index === activeIndex ? 'true' : undefined}
          tabIndex={index === activeIndex ? 0 : -1}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              index === activeIndex
                ? 'bg-sp-blue-500 dark:bg-sp-blue-400'
                : 'bg-sp-gray-500 group-hover:bg-sp-gray-600 dark:bg-sp-gray-400 dark:group-hover:bg-sp-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
};

export default PaginationDots;
