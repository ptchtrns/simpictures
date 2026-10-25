import { notFound } from 'next/navigation';

// Lets the @pictureModal catch-all pair with routes outside (app), e.g. /auth.
const Default = () => {
  notFound();
};

export default Default;
