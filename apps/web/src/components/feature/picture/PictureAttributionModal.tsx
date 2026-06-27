import { pgFullPicture } from '@/types/data/pgPicture';
import { Button } from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import { Dispatch, SetStateAction, useContext } from 'react';
import PictureDisplay from './PictureDisplay';
import ShareLinkComponent from '@/components/common/ShareLinkComponent';
import { ThemedLink } from '@/components/common/ThemedLink';
import downloadFile from '@/lib/utils/downloadFile';
import { faCheck, faDownload } from '@fortawesome/free-solid-svg-icons';
import { AuthContext } from '../auth/AuthWrapper';
import Image from 'next/image';
import Link from 'next/link';
import { ModalContext } from '@/components/layout/ModalWrapper';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { getPictureTitle } from '@simpictures/shared';

const PictureAttributionModal = ({
  isOpen,
  setIsOpen,
  data,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: pgFullPicture;
}) => {
  const { user } = useContext(AuthContext);
  const { resetModals } = useContext(ModalContext);
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      label="Share and license"
    >
      <h2>Share</h2>
      <div className="w-full lg:w-[80%] mx-auto mb-4 mt-6">
        <PictureDisplay
          image={data.image}
          alt={getPictureTitle({
            category: data.category,
            subcategory: data.subcategory,
            locationPrefix: data.locationPrefix,
            aircraftName: data.aircraftName,
            locationAirportIcao: data.locationAirportIcao,
            locationString: data.locationString,
            flightsimName: data.flightsimName,
            username: data.userUsername,
          })}
          storageVersion={data.storageVersion}
          size="full"
          aspectRatio={data.aspectRatio}
          previewHash={data.previewHash}
        />
      </div>
      <div className="mt-4">
        <ShareLinkComponent
          id={data.id.toString()}
          url={
            data.isPublished
              ? `https://simpictures.com/picture/${data.id}`
              : `https://simpictures.com/picture/preview/${data.previewUuid}`
          }
          shareText="Check out this picture!"
        />
      </div>
      <h3 className="mb-2 mt-5">License information</h3>
      {data.usageOutside && (
        <>
          <p className="my-1">
            The image may be copied and distributed for any purpose, including
            commercial use, provided attribution is given. Learn more about this
            license here:{' '}
            <ThemedLink
              withIcon
              href="https://creativecommons.org/licenses/by-nd/4.0/"
              isExternal
            >
              Creative Commons BY-ND 4.0
            </ThemedLink>
            .
          </p>
          <p className="my-1">
            If you remix, transform, or build upon the image, you may not
            distribute the modified material. Attribution is required, but the
            use of the image does not imply endorsement by the author.
          </p>
          <p className="my-1">
            Here is an example of how you can attribute the author under this
            license:
          </p>
          <p className="my-1 text-sm">
            <i>
              Picture by {data.userUsername} on https://simpictures.com/member/
              {data.userUsername}, licensed under Creative Commons BY-ND
              (https://creativecommons.org/licenses/by-nd/4.0/).
            </i>
          </p>
        </>
      )}
      {!data.usageOutside && (
        <>
          <p className="my-1">
            This image cannot be copied or redistributed without the
            author&apos;s explicit permission. Sharing the URL to the image on
            the website is allowed.
          </p>
        </>
      )}
      {data.usageOutside && (
        <>
          <h3 className="mb-2 mt-5">Download</h3>
          <Button
            onClick={() =>
              downloadFile(
                `https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`,
                `Picture by ${data.userUsername}.jpg`,
              )
            }
            icon={faDownload}
            text="Download"
            variant="green"
            className="my-2"
          />
          <p className="my-1">
            Please read license information before downloading this image.
          </p>
        </>
      )}
      {user && user.status === 'moderator' && (
        <>
          <h3 className="mb-2 mt-5">Info for screeners</h3>
          <p className="my-1">
            Download link:{' '}
            <ThemedLink
              isExternal
              withIcon
              href={`https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`}
            >
              https://d1ikoftgz8tdc3.cloudfront.net/{data.image}.jpg
            </ThemedLink>
          </p>
          {data.moderatorUsername && (
            <div className="py-1 flex items-center gap-2">
              Screened by{' '}
              <Link
                href={'/member/' + data.moderatorUsername}
                className="inline-flex items-center gap-2 font-bold"
                onClick={() => resetModals()}
              >
                <div className="size-6 inline-block relative">
                  <Image
                    {...generatePfpWithPreview(
                      data.moderatorPfp,
                      data.moderatorPfpPreviewHash,
                      data.moderatorPfpStorageVersion,
                      'small',
                    )}
                    fill
                    alt={`${data.moderatorUsername}'s profile picture`}
                    quality={100}
                    className="rounded-full"
                  />
                </div>
                {data.moderatorUsername}
              </Link>
            </div>
          )}
          <p className="my-1">
            Users allows sharing on social media:{' '}
            {data.userSharing ? 'Yes' : 'No'}
          </p>
          <p className="my-1">Moderator notes: {data.notes}</p>
        </>
      )}
      <Button
        text="Ok"
        icon={faCheck}
        onClick={() => setIsOpen(false)}
        variant="blue"
        className="mt-4"
      />
    </Modal>
  );
};

export default PictureAttributionModal;
