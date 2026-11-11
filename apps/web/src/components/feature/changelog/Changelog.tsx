import { ThemedLink } from '@/components/common/ThemedLink';
import Image from 'next/image';

const Changelog = ({ closeModal }: { closeModal: () => void }) => {
  return (
    <div>
      <Image
        src="https://cdn.simpictures.com/blog/simpictures-1-3-the-foundation-update/cover.jpg"
        alt="SimPictures 1.3 update"
        width={1200}
        height={630}
        className="rounded-xl mb-8"
        unoptimized
      />
      <h2 className="text-2xl font-bold mb-2">SimPictures 1.3 is here!</h2>
      <p className="mt-2 mb-4">Here&apos;s the brief changelog:</p>
      <ul className="list-disc space-y-2.5">
        <li>
          <strong>SimPictures CDN v2:</strong> A new image pipeline with
          on-board image optimization for faster loading, plus custom watermark
          positioning with adjustable size, color, and opacity.
        </li>
        <li>
          <strong>Reworked Screening Workflow:</strong> Screeners now pull
          submissions from a queue, with Skip and Escalate actions, multiple
          screener opinions, and a built-in centering tool.
        </li>
        <li>
          <strong>Updated Picture Categories & Guidelines:</strong> Rejection
          reasons now come with descriptions, and screening strictness is
          tailored to each category.
        </li>
        <li>
          <strong>Faster Gallery & Picture Viewer:</strong> A fixed grid with
          consistent 16:9 thumbnails, faster image loading, keyboard navigation,
          and fullscreen viewing for blog images.
        </li>
        <li>
          <strong>Reworked Upload Experience:</strong> Save unfinished uploads
          as drafts, apply watermarks during upload, and enjoy a reorganized,
          better-grouped upload form.
        </li>
        <li>
          <strong>Redesigned Home Page:</strong> VATSIM, IVAO, and Where2Fly
          info now sits alongside blog posts in a more compact layout,
          especially on mobile.
        </li>
        <li>
          <strong>Reworked Settings:</strong> New Sessions section for managing
          active logins, a new Connections section for linking your Discord
          account, and a reworked Profile page.
        </li>
        <li>
          <strong>Discord Integration:</strong> Linking your Discord account is
          now required to access channels on our Discord server.
        </li>
        <li>
          <strong>Better Notifications:</strong> Refreshed email design with
          more useful information, including rejection reasons.
        </li>
        <li>
          <strong>Accessibility Improvements:</strong> Better semantic HTML and
          ARIA support, a new &quot;Skip to content&quot; button, and
          confirmation prompts to reduce accidental endless scrolling.
        </li>
        <li>
          <strong>Modernized Codebase:</strong> Migrated to a monorepo and
          upgraded to the latest Next.js, improving performance, reliability,
          and the pace of future development.
        </li>
      </ul>
      <p className="mt-4 mb-4">
        Thank you for being part of the community, and enjoy the new features!
        You can read the blog post{' '}
        <ThemedLink
          href="/blog/simpictures-1-3-the-foundation-update"
          onClick={() => {
            closeModal();
          }}
          ariaLabel="Read the SimPictures 1.3 changelog"
        >
          here
        </ThemedLink>
        .
      </p>
    </div>
  );
};

export default Changelog;
