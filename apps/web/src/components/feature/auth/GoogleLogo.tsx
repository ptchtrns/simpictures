/*
 * The standard color Google "G", required on Google sign-in buttons. An <img>
 * keeps the SVG's gradient and filter IDs out of the page's DOM.
 */
const GoogleLogo = () => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src="/google-g.svg" alt="" className="size-4" draggable={false} />
);

export default GoogleLogo;
