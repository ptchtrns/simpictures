import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Policies",
};

export default async function Developers() {
  return (
    <div>
      <h1 className="text-2xl font-black mt-2 md:mt-10 mb-4">Docs</h1>
      <div>
        <StyledLink withIcon href="/docs/about">
          About
        </StyledLink>
      </div>
      <div>
        <StyledLink withIcon href="/docs/guidelines">
          Guidelines
        </StyledLink>
      </div>
      <div>
        <StyledLink withIcon href="/docs/privacy">
          Privacy Policy
        </StyledLink>
      </div>
      <div>
        <StyledLink withIcon href="/docs/terms">
          Terms of Service
        </StyledLink>
      </div>
      <div>
        <StyledLink withIcon href="/docs/cookies">
          Cookies
        </StyledLink>
      </div>
      <div>
        <StyledLink withIcon href="/docs/acknowledgements">
          Acknowledgements
        </StyledLink>
      </div>
    </div>
  );
}
