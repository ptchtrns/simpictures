import { useEffect, useRef, useState } from 'react';

function useSticky(precision: number) {
  const ref = useRef<HTMLDivElement>(null);

  const [isSticky, setIsSticky] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      setIsSticky(rect.top <= precision); // triggers when top of sentinel reaches precision
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // initialize state
    return () => window.removeEventListener('scroll', handleScroll);
  }, [precision]);

  return { ref, isSticky };
}

export default useSticky;
