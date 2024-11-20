import { StyledLink } from "../components/styledComponents/StyledLink";

export default function NotFound() {
  return (
    <>
      <div className="mx-6 pt-24 sm:mx-12 md:mx-24 xl:mx-32 2xl:w-[1300px] 2xl:mx-auto">
        <h1 className="mt-2 md:mt-10">404 not found</h1>
        <p className="mt-6">
          Oops! It looks like the page you&apos;re looking for is missing.
        </p>
        <StyledLink href="/" className="mt-4 block" withIcon>
          Go to the app.
        </StyledLink>
        <StyledLink
          href="https://simpictures.com/"
          className="mt-4 block"
          withIcon
        >
          Visit the home page.
        </StyledLink>
      </div>
    </>
  );
}
