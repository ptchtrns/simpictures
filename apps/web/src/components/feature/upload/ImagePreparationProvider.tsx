'use client';

import { PictureRow } from '@/db/queries/pictures';
import { useProcessingRefresh } from '@/lib/hooks/useProcessingRefresh';
import {
  createContext,
  Dispatch,
  ReactNode,
  RefObject,
  SetStateAction,
  useContext,
  useRef,
  useState,
} from 'react';
import { Area } from 'react-easy-crop';

const ImagePreparationContext = createContext<{
  ratio: number;
  setRatio: Dispatch<SetStateAction<number>>;
  zoom: number;
  setZoom: Dispatch<SetStateAction<number>>;
  crop: { x: number; y: number };
  setCrop: Dispatch<SetStateAction<{ x: number; y: number }>>;
  previewURL: string;
  setPreviewURL: Dispatch<SetStateAction<string>>;
  croppedAreaPixels: Area;
  setCroppedAreaPixels: Dispatch<SetStateAction<Area>>;
  acceptedFile: File | null;
  setAcceptedFile: Dispatch<SetStateAction<File | null>>;
  inputRef: RefObject<HTMLInputElement | null> | null;
  drafts: PictureRow[];
  uploadLimit: UploadLimit;
}>({
  ratio: 3 / 2,
  setRatio: () => {},
  zoom: 1,
  setZoom: () => {},
  crop: { x: 0, y: 0 },
  setCrop: () => {},
  previewURL: '',
  setPreviewURL: () => {},
  croppedAreaPixels: {
    width: 0,
    height: 0,
    x: 0,
    y: 0,
  },
  setCroppedAreaPixels: () => {},
  acceptedFile: null,
  setAcceptedFile: () => {},
  inputRef: null,
  drafts: [],
  uploadLimit: { current: 0, limit: 0, hasAcceptedPicture: false },
});

type UploadLimit = {
  current: number;
  limit: number;
  hasAcceptedPicture: boolean;
};

export type UploadData = {
  uploadLimit: UploadLimit;
  drafts: PictureRow[];
};

export const ImagePreparationProvider = ({
  children,
  uploadData,
}: {
  children: ReactNode;
  uploadData: UploadData;
}) => {
  const [ratio, setRatio] = useState<number>(16 / 9);
  const [zoom, setZoom] = useState<number>(1);
  const [crop, setCrop] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [previewURL, setPreviewURL] = useState('');
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area>({
    width: 0,
    height: 0,
    x: 0,
    y: 0,
  });
  const [acceptedFile, setAcceptedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useProcessingRefresh(
    uploadData.drafts.some((draft) => draft.screeningStatus === 'processing'),
  );

  const value = {
    ratio,
    setRatio,
    zoom,
    setZoom,
    crop,
    setCrop,
    previewURL,
    setPreviewURL,
    croppedAreaPixels,
    setCroppedAreaPixels,
    acceptedFile,
    setAcceptedFile,
    inputRef,
    drafts: uploadData.drafts,
    uploadLimit: uploadData.uploadLimit,
  };

  return (
    <ImagePreparationContext.Provider value={value}>
      {children}
    </ImagePreparationContext.Provider>
  );
};

export const useImagePreparation = () => {
  const context = useContext(ImagePreparationContext);

  if (!context) {
    throw new Error(
      'useImagePreparation must be used within ImagePreparationProvider',
    );
  }

  return context;
};
