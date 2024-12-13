import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import Image from "next/image";

const Changelog = () => {
  return (
    <div>
      <Image
        src="https://dsnlhrsdkgpnq.cloudfront.net/675b461a4ebe10668eb4a5c3.jpg"
        alt="SimPictures 1.1 update"
        width={1200}
        height={630}
        className="with-rounded mb-8"
      />
      <h2 className="text-2xl font-bold mb-6">SimPictures 1.1 Released!</h2>
      <p className="mt-4 mb-6">Here&apos;s the brief changelog:</p>
      <ul className="list-disc space-y-4">
        <li>
          <strong>Notifications:</strong> Get in-app and email alerts for
          submissions, comments, likes, and replies. Customize these in
          Notification Settings.
        </li>
        <li>
          <strong>Enhanced Sharing Options:</strong> Share your screenshots
          instantly, even before approval, and use the new share modal for
          social media or direct links.
        </li>
        <li>
          <strong>Better Control:</strong> Manage whether your pictures can
          appear on SimPictures&apos; social media directly in your account
          settings.
        </li>
        <li>
          <strong>Improved Mobile Navigation:</strong> A new, intuitive
          navigation bar makes accessing features easier on mobile devices.
        </li>
        <li>
          <strong>Theme Preferences:</strong> Choose between dark and light
          modes independently of your system settings.
        </li>
        <li>
          <strong>UI and Search Enhancements:</strong> Updated design across the
          site and a reorganized search page for better usability.
        </li>
        <li>
          <strong>Appeals for Rejected Images:</strong> Contact us directly to
          appeal decisions with a visible appeal email for applicable cases.
        </li>
        <li>
          <strong>Meet the Team:</strong> Updated bios in the About section to
          showcase the awesome people behind SimPictures.
        </li>
        <li>
          <strong>Updated Terms:</strong> Revised Terms of Service and Privacy
          Policy to align with the latest updates.
        </li>
      </ul>
      <p className="mt-6 mb-4">
        Thank you for being part of the community, and enjoy the new features!
        You can read the whole changelog{" "}
        <StyledLink href="https://simpictures.com/blog/675b461a4ebe10668eb4a5c3">
          here
        </StyledLink>
        .
      </p>
    </div>
  );
};

export default Changelog;
