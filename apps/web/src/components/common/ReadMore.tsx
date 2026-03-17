'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';

interface ReadMoreProps {
  children: ReactNode;
  maxLines: number;
  onToggle?: () => void;
}

/**
 * This is ChatGPT-generated
 * @param param0
 * @returns
 */

const ReadMore = ({ children, maxLines, onToggle }: ReadMoreProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showToggle, setShowToggle] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateShowToggle = () => {
      if (contentRef.current) {
        const lineHeight = parseFloat(
          window.getComputedStyle(contentRef.current).lineHeight || '0',
        );
        const maxHeight = lineHeight * maxLines;
        setShowToggle(contentRef.current.scrollHeight > maxHeight);
      }
    };

    updateShowToggle(); // Check on initial render and content change

    // Set up a ResizeObserver to handle dynamic content changes
    const observer = new ResizeObserver(updateShowToggle);
    const currentRef = contentRef.current; // Store the current ref value

    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef); // Use the stored ref value here
      }
    };
  }, [children, maxLines]);

  const toggleContent = () => {
    setIsExpanded(!isExpanded);
    if (onToggle) onToggle();
  };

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
          className={`cursor-pointer ${isExpanded ? 'text-sp-gray-500 dark:text-sp-gray-400' : 'text-sp-blue-400'}`}
          onClick={toggleContent}
          onKeyDown={(e) => e.key === 'Enter' && toggleContent()}
          tabIndex={0}
        >
          {isExpanded ? 'Read less' : 'Read more...'}
        </span>
      )}
    </div>
  );
};

export default ReadMore;
