import React, { useState, useRef, useEffect } from 'react';

interface ReadMoreProps {
  children: React.ReactNode;
  maxLines: number;
}

/**
 * This is ChatGPT-generated
 * @param param0 
 * @returns 
 */

const ReadMore: React.FC<ReadMoreProps> = ({ children, maxLines }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showToggle, setShowToggle] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateShowToggle = () => {
      if (contentRef.current) {
        const lineHeight = parseFloat(window.getComputedStyle(contentRef.current).lineHeight || "0");
        const maxHeight = lineHeight * maxLines;
        setShowToggle(contentRef.current.scrollHeight > maxHeight);
      }
    };

    updateShowToggle(); // Check on initial render and content change

    // Set up a ResizeObserver to handle dynamic content changes
    const observer = new ResizeObserver(updateShowToggle);
    if (contentRef.current) {
      observer.observe(contentRef.current);
    }

    return () => {
      if (contentRef.current) {
        observer.unobserve(contentRef.current);
      }
    };
  }, [children, maxLines]);

  const toggleContent = () => setIsExpanded(!isExpanded);

  return (
    <div>
      <div
        ref={contentRef}
        style={{
          maxHeight: !isExpanded ? `${maxLines * 1.5}em` : 'none',
          overflow: 'hidden',
        }}
        className="relative"
      >
        {children}
      </div>
      {showToggle && (
        <span
          className="text-color-secondary cursor-pointer"
          onClick={toggleContent}
        >
          {isExpanded ? 'Read less' : 'Read more...'}
        </span>
      )}
    </div>
  );
};

export default ReadMore;
