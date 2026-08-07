'use client';

import sanitizeHtml from 'sanitize-html';

const SanitizeContent = ({
  data,
  className,
  allowedTags,
  allowedAttributes,
}: {
  data: string;
  className?: string;
  allowedTags?: string[];
  allowedAttributes?: { [key: string]: string[] };
}) => {
  const sanitizedContent = sanitizeHtml(data, {
    allowedTags: allowedTags || [],
    allowedAttributes: allowedAttributes || {},
    disallowedTagsMode: 'escape',
  });

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
    />
  );
};

export default SanitizeContent;
