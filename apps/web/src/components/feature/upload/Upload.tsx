'use client';

import { Activity, useState } from 'react';
import SelectFile from './SelectFile';
import Crop from './Crop';
import { useImagePreparation } from './ImagePreparationProvider';
import BlockElement from '@/components/common/BlockElement';
import Drafts from './Drafts';
import WelcomeModal from './WelcomeModal';

const UploadLimitIndicator = () => {
  const { uploadLimit, isUploadDataLoaded } = useImagePreparation();

  if (!isUploadDataLoaded) return null;

  const { current, limit } = uploadLimit;
  const isFull = limit !== 0 && current >= limit;

  return (
    <div className="flex flex-col gap-1">
      <progress
        value={limit !== 0 ? current / limit : 0}
        className="
          w-full max-w-64 h-3 rounded-full bg-sp-gray-300
          [&::-webkit-progress-bar]:rounded-full
          [&::-webkit-progress-value]:rounded-full
          [&::-webkit-progress-bar]:bg-transparent
          [&::-webkit-progress-value]:bg-sp-blue-400
          [&::-moz-progress-bar]:rounded-full
          [&::-moz-progress-bar]:bg-sp-blue-400
        "
      ></progress>
      <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400">
        {current}&#47;{limit} pictures in the queue
        {isFull && ' — queue full, wait for screening before uploading more'}
      </span>
    </div>
  );
};

const Upload = () => {
  const { acceptedFile, uploadLimit, isUploadDataLoaded, drafts } =
    useImagePreparation();
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const welcomeIsOpen =
    !welcomeDismissed && isUploadDataLoaded && !uploadLimit.hasAcceptedPicture;

  return (
    <div>
      <Activity mode={acceptedFile ? 'hidden' : 'visible'}>
        <BlockElement className="p-4 md:p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 flex flex-col gap-3">
              <div>
                <h2 className="text-lg font-semibold">Upload a picture</h2>
                <p className="text-sp-gray-500 dark:text-sp-gray-400">
                  Pick a picture to crop and describe before submitting it for
                  screening.
                </p>
              </div>
              <div className="grow min-h-64 md:min-h-[calc(85vh-16rem)]">
                <SelectFile />
              </div>
              <UploadLimitIndicator />
            </div>
            {drafts.length > 0 && (
              <>
                <div className="border-t md:border-t-0 md:border-l border-sp-gray-200 dark:border-sp-gray-600" />
                <div className="flex-1 flex flex-col gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">Continue a draft</h2>
                    <p className="text-sp-gray-500 dark:text-sp-gray-400">
                      Pictures you have uploaded but not yet submitted. Open one
                      to fill in its details and submit it.
                    </p>
                  </div>
                  <div className="grow overflow-y-auto md:max-h-[calc(85vh-16rem)]">
                    <Drafts />
                  </div>
                </div>
              </>
            )}
          </div>
        </BlockElement>
      </Activity>

      <Activity mode={acceptedFile ? 'visible' : 'hidden'}>
        <Crop />
      </Activity>

      <WelcomeModal
        isOpen={welcomeIsOpen}
        onClose={() => setWelcomeDismissed(true)}
      />
    </div>
  );
};

export default Upload;
