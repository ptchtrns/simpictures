import type { PictureRow } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import { Dispatch, SetStateAction } from 'react';
import PictureDisplay from './PictureDisplay';
import ShareLinkComponent from '@/components/common/ShareLinkComponent';
import { ThemedLink } from '@/components/common/ThemedLink';
import downloadFile from '@/lib/utils/downloadFile';
import { faCheck, faDownload } from '@fortawesome/free-solid-svg-icons';
import { generatePictureUrl, getPictureTitle } from '@simpictures/shared';

const PictureAttributionModal = ({
  isOpen,
  setIsOpen,
  data,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: PictureRow;
}) => {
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
          alt={getPictureTitle(
            { ...data, username: data.userUsername },
            { seo: true },
          )}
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
            data.status === 'accepted'
              ? `https://simpictures.com/picture/${data.id}`
              : `https://simpictures.com/picture/preview/${data.previewUuid}`
          }
          shareText="Check out this picture!"
        />
      </div>
      <h3 className="mb-2 mt-5">License information</h3>
      {data.license === 'CC BY-ND 4.0' && (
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
      {data.license !== 'CC BY-ND 4.0' && (
        <>
          <p className="my-1">
            This image cannot be copied or redistributed without the
            author&apos;s explicit permission. Sharing the URL to the image on
            the website is allowed.
          </p>
        </>
      )}
      {data.license === 'CC BY-ND 4.0' && (
        <>
          <h3 className="mb-2 mt-5">Download</h3>
          <Button
            onClick={() =>
              downloadFile(
                generatePictureUrl(data.storageVersion, data.image, 'full'),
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
