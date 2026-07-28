'use client';

import { PictureCategoryValue } from '@simpictures/shared';
import { createContext, Dispatch, RefObject, SetStateAction } from 'react';
import { Area } from 'react-easy-crop';
import {
  Control,
  FieldErrors,
  UseFormGetValues,
  UseFormRegister,
  UseFormSetValue,
  UseFormTrigger,
  UseFormWatch,
} from 'react-hook-form';

type SelectOption = { value: string; label: string };

type CategoryOption = { value: PictureCategoryValue; label: string };

export type UploadPictureFormInputs = {
  flightsim: SelectOption | null;
  category: CategoryOption | null;
  aircraftReg: string;
  airline: SelectOption | null;
  departure: SelectOption | null;
  arrival: SelectOption | null;
  aircraft: SelectOption | null;
  flightNumber: string;
  callsign: string;
  blockTime: string;
  subcategory: SelectOption | null;
  locationType: 'airport' | 'custom';
  locationAirport: SelectOption | null;
  customLocation: string;
  addons: SelectOption[];
  description: string;
  license: 'CC BY-ND 4.0' | 'All Rights Reserved' | '';
};

export const UploadContext = createContext<{
  step: 'select' | 'crop' | 'metadata';
  setStep: Dispatch<SetStateAction<'select' | 'crop' | 'metadata'>>;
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
  control: Control<
    UploadPictureFormInputs,
    any, // eslint-disable-line @typescript-eslint/no-explicit-any
    UploadPictureFormInputs
  > | null;
  watch: UseFormWatch<UploadPictureFormInputs> | null;
  register: UseFormRegister<UploadPictureFormInputs> | null;
  setValue: UseFormSetValue<UploadPictureFormInputs> | null;
  getValues: UseFormGetValues<UploadPictureFormInputs> | null;
  trigger: UseFormTrigger<UploadPictureFormInputs> | null;
  errors: FieldErrors<UploadPictureFormInputs> | null;
  inputRef: RefObject<HTMLInputElement | null> | null;
}>({
  step: 'select',
  setStep: () => {},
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
  control: null,
  watch: null,
  register: null,
  setValue: null,
  getValues: null,
  trigger: null,
  errors: null,
  inputRef: null,
});
