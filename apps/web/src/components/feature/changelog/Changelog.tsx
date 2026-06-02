import { ThemedLink } from '@/components/common/ThemedLink';
import Image from 'next/image';

const Changelog = ({ closeModal }: { closeModal: () => void }) => {
  return (
    <div>
      <Image
        src="https://dsnlhrsdkgpnq.cloudfront.net/simpictures-1-2-is-here/1.2.jpg"
        alt="SimPictures 1.2 update"
        width={1200}
        height={630}
        className="rounded-xl mb-8"
      />
      <h2 className="text-2xl font-bold mb-6">SimPictures 1.2 is here!</h2>
      <p className="mt-4 mb-6">Here&apos;s the brief changelog:</p>
      <ul className="list-disc space-y-4">
        <li>
          <strong>New Domain:</strong> SimPictures now lives at{' '}
          <code>simpictures.com</code>—no more <code>app.</code> prefix.
          Simpler, faster, and easier to remember.
        </li>
        <li>
          <strong>Revamped Homepage:</strong> Fresh layout with featured
          pictures, live VATSIM/IVAO events, blog posts, and a new challenging
          weather section powered by Where2Fly.
        </li>
        <li>
          <strong>Improved Picture Pages:</strong> Cleaner design, fullscreen
          view, emoji selector in comments, and ability to see who liked your
          post.
        </li>
        <li>
          <strong>Masonry Grid:</strong> Browse pictures in a dynamic grid
          layout that fits more images at once. Switch back to list view
          anytime.
        </li>
        <li>
          <strong>Highlighted Shots:</strong> Moderators can now feature your
          pictures—highlighted content is showcased prominently on the homepage.
        </li>
        <li>
          <strong>Discord Bot:</strong> New pictures are automatically posted to
          the SimPictures Discord <code>#feed</code> channel. Join the
          conversation!
        </li>
        <li>
          <strong>New Sign-Up Flow:</strong> Choose your notification
          preferences when creating your account. Now includes highlight alerts.
        </li>
        <li>
          <strong>UI & Design Enhancements:</strong> Dozens of small
          improvements across the app, including color tweaks, a better mobile
          menu, and a new footer.
        </li>
        <li>
          <strong>Updated Blog & Backend:</strong> Improved layout, performance
          optimizations, new labels, and better post linking.
        </li>
        <li>
          <strong>New Cropping Aid:</strong> A horizontal line helps you center
          aircraft better when uploading.
        </li>
        <li>
          <strong>Updated Social Embeds:</strong> When sharing, embeds now
          reflect your picture’s color theme and include your profile and
          username.
        </li>
        <li>
          <strong>Policy Update:</strong> We removed the checkbox for social
          media sharing consent (due to low usage) and updated the Terms of
          Service accordingly.
        </li>
      </ul>
      <p className="mt-6 mb-4">
        Thank you for being part of the community, and enjoy the new features!
        You can read the whole changelog{' '}
        <ThemedLink
          href="/blog/simpictures-1-2-is-here"
          onClick={() => {
            closeModal();
          }}
          ariaLabel="Read the SimPictures 1.2 changelog"
        >
          here
        </ThemedLink>
        .
      </p>
    </div>
  );
};

export default Changelog;
