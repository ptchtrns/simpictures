import Image from 'next/image';
import Link from 'next/link';
import { USER_ROLE_LABELS } from '@simpictures/shared';
import { selectPatreonSupporters } from '@/db/queries/users';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';

const SupportSupporters = async () => {
  const supporters = await selectPatreonSupporters();
  if (supporters.length === 0) return null;

  return (
    <section>
      <h2 className="text-center mb-8">Thank you to our supporters</h2>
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
    </section>
  );
};

export default SupportSupporters;
