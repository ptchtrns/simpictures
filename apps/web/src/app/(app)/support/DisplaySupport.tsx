import Image from 'next/image';
import Link from 'next/link';
import { faPatreon } from '@fortawesome/free-brands-svg-icons';
import { USER_ROLE_LABELS } from '@simpictures/shared';
import type { PatreonSupporterRow } from '@/db/queries/users';
import { Button } from '@/components/common/Button';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import SimPicturesLogo from '@/components/layout/Logo';

const DisplaySupport = ({
  supporters,
}: {
  supporters: PatreonSupporterRow[];
}) => {
  return (
    <div className="items-center">
      <div className="text-center mt-6 mb-16">
        <SimPicturesLogo className="inline-block mb-8 size-12" />
        <h1 className="mb-4">Support SimPictures</h1>
        <p className="text-lg text-sp-gray-500 dark:text-sp-gray-400 max-w-150 mx-auto mb-8">
          SimPictures is developed by me alone and funded entirely by its
          community. Supporting me on Patreon helps cover hosting,
          infrastructure, and development costs, and comes with a badge, a
          shout-out, and increased upload limits on higher tiers.
        </p>
        <Button
          icon={faPatreon}
          href={process.env.NEXT_PUBLIC_PATREON_URL ?? ''}
          isExternal
          variant="patreon"
          text="Support SimPictures on Patreon"
          className="inline-flex"
        />
      </div>

      {supporters.length > 0 && (
        <div>
          <h2 className="text-center mb-8">Our supporters</h2>
          <div className="flex flex-wrap justify-center gap-6">
            {supporters.map((supporter) => (
              <Link
                key={supporter.username}
                href={`/member/${supporter.username}`}
                className="flex flex-col items-center gap-2 w-24"
              >
                <div className="w-16 h-16 relative">
                  <Image
                    {...generatePfpWithPreview(
                      supporter.pfp,
                      supporter.pfpPreviewHash,
                      supporter.pfpStorageVersion,
                      'small',
                    )}
                    fill
                    alt={`${supporter.username}'s profile picture`}
                    quality={100}
                    className="border-4 border-white dark:border-sp-gray-700 rounded-full"
                  />
                </div>
                <span className="text-sm font-bold text-center truncate w-full">
                  {supporter.username}
                </span>
                <span className="text-xs text-sp-gray-500 dark:text-sp-gray-400 text-center">
                  {USER_ROLE_LABELS[supporter.tier]}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DisplaySupport;
