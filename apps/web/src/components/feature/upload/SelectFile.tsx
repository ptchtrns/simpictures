import { faCloudArrowUp } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/lib/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useImagePreparation } from './ImagePreparationProvider';
import { useCallback, useEffect, useState } from 'react';

const SelectFile = () => {
  const { inputRef, setPreviewURL, setAcceptedFile } = useImagePreparation();

  const [isDragging, setIsDragging] = useState(false);

  const handleClick = () => {
    if (inputRef) inputRef.current?.click();
  };

  const onDrop = useCallback(
    (files: File[]) => {
      if (files && files.length > 0) {
        const validFiles = files.filter(
          (file) => file.type === 'image/jpeg' || file.type === 'image/png',
        );
        if (validFiles.length === 0)
          return alert('Only .png and .jpeg files allowed');
        setPreviewURL(URL.createObjectURL(files[0]));
        setAcceptedFile(files[0]);
      }
    },
    [setPreviewURL, setAcceptedFile],
  );

  // Handle drag-and-drop
  useEffect(() => {
    const handleDragOver = (event: DragEvent) => {
      event.preventDefault();
      setIsDragging(true);
    };

    const handleDrop = (event: DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
      const files = event.dataTransfer?.files;
      if (files?.length) {
        onDrop(Array.from(files));
      }
    };

    const handleDragLeave = () => setIsDragging(false);

    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);
    document.addEventListener('dragleave', handleDragLeave);

    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('drop', handleDrop);
      document.removeEventListener('dragleave', handleDragLeave);
    };
  }, [onDrop]);

  // Handle paste
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      const files = Array.from(items)
        .filter((item) => item.kind === 'file')
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null);

      if (files.length) {
        event.preventDefault();
        onDrop(files);
      }
    };

    document.addEventListener('paste', handlePaste);

    return () => document.removeEventListener('paste', handlePaste);
  }, [onDrop]);

  return (
    <>
      <input
        type="file"
        ref={inputRef}
        style={{ display: 'none' }}
        accept="image/jpeg,image/png"
        onChange={(e) => {
          if (e.target.files) onDrop(Array.from(e.target.files));
        }}
      />
      <button
        type="button"
        className={cn(
          'w-full h-full rounded-xl border-2 border-dashed border-sp-gray-300 dark:border-sp-gray-500 flex justify-center items-center text-center flex-col cursor-pointer',
          isDragging
            ? 'bg-gray-300'
            : 'hover:bg-sp-gray-200 dark:hover:bg-sp-gray-500',
        )}
        onClick={handleClick}
      >
        <div>
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faCloudArrowUp}
            className="text-8xl mb-2"
          />
        </div>
        <span className="px-4 text-pretty">
          Drag and drop, click here or paste (ctrl + v) to upload a picture
        </span>
      </button>
    </>
  );
};

export default SelectFile;
