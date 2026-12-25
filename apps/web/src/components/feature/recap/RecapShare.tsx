'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import {
  faCopy,
  faDownload,
  faShareNodes,
} from '@fortawesome/free-solid-svg-icons';

import { Button } from '@/components/common/Button';
import FormMessage from '@/components/common/FormMessage';
import Modal from '@/components/common/Modal';
import SkeletonElement from '@/components/common/SkeletonElement';
import { recapPath } from '@/lib/constants/recap';
import downloadFile from '@/lib/utils/downloadFile';
import { absoluteUrl } from '@/lib/utils/pageMetadata';

type Message = { type: 'success' | 'error'; text: string };

const RecapSharePanel = ({ year }: { year: number }) => {
  const [message, setMessage] = useState<Message | null>(null);

  // Loaded before anything is clicked, browsers only share right after a click
  const { data, isError } = useQuery({
    queryKey: ['recapImage', year],
    queryFn: async () => {
      const res = await fetch(`/api/v1/me/recap/${year}/image`);
      if (!res.ok) throw new Error('Unexpected error');
      const file = new File(
        [await res.blob()],
        `simpictures-${year}-recap.png`,
        { type: 'image/png' },
      );
      return { file, url: URL.createObjectURL(file) };
    },
    // Drawn anew on each opening
    staleTime: Infinity,
    gcTime: 0,
    retry: 1,
  });

  const url = data?.url;
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url);
  }, [url]);

  if (isError)
    return (
      <FormMessage>
        The image could not be created. Please try again later.
      </FormMessage>
    );

  const share = async (file: File) => {
    try {
      await navigator.share({
        files: [file],
        text: `My ${year} on SimPictures: ${absoluteUrl(recapPath(year))}`,
      });
    } catch (error) {
      // Closing the share menu is not a failure
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessage({ type: 'error', text: 'The image could not be shared.' });
    }
  };

  const copy = async (file: File) => {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ [file.type]: file }),
      ]);
      setMessage({ type: 'success', text: 'Image copied!' });
    } catch {
      setMessage({ type: 'error', text: 'The image could not be copied.' });
    }
  };

  // At most 60vh tall
  const previewClass = 'aspect-4/5 w-full max-w-[48vh] mx-auto rounded-xl';

  return (
    <div className="flex flex-col gap-4">
      {data ? (
        <Image
          src={data.url}
          alt={`Your ${year} on SimPictures`}
          width={1080}
          height={1350}
          unoptimized
          className={previewClass}
        />
      ) : (
        <SkeletonElement className={previewClass} />
      )}
      {data && (
        <div className="flex flex-wrap justify-center gap-2">
          {navigator.canShare?.({ files: [data.file] }) ? (
            <Button
              icon={faShareNodes}
              variant="blue"
              text="Share"
              onClick={() => share(data.file)}
            />
          ) : (
            <Button
              icon={faCopy}
              variant="blue"
              text="Copy image"
              onClick={() => copy(data.file)}
            />
          )}
          <Button
            icon={faDownload}
            text="Save image"
            onClick={() => downloadFile(data.url, data.file.name)}
          />
        </div>
      )}
      {message && (
        <FormMessage type={message.type} className="text-center">
          {message.text}
        </FormMessage>
      )}
    </div>
  );
};

/* Button that opens the member's year as an image to save or share. */
const RecapShare = ({ year }: { year: number }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        icon={faShareNodes}
        variant="white"
        text="Share your year"
        className="shrink-0"
        onClick={() => setIsOpen(true)}
      />
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        label="Share your year"
        isNarrow
        withCloseButton
      >
        <h2 className="mb-4">Share your year</h2>
        {/* Closed modals keep their content, the image is only drawn when asked */}
        {isOpen && <RecapSharePanel year={year} />}
      </Modal>
    </>
  );
};

export default RecapShare;
