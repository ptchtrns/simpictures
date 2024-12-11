"use client";

import sanitizeHtml from "sanitize-html";

const SanitizeContent = ({
  data,
  className,
}: {
  data: string;
  className?: string;
}) => {
  const sanitizedContent = sanitizeHtml(data, {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: "escape",
  });

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
    />
  );
};

export default SanitizeContent;
