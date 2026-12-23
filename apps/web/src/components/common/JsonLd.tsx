/* Structured data for search engines, see lib/utils/structuredData. */
const JsonLd = ({ data }: { data: object }) => (
  <script
    type="application/ld+json"
    // Escaped, as the data holds text written by users
    dangerouslySetInnerHTML={{
      __html: JSON.stringify(data).replace(/</g, '\\u003c'),
    }}
  />
);

export default JsonLd;
