export type FieldError = Record<string, string>;

export type ApiResponse<T = unknown> = {
  message?: string;
  data?: T;
  fieldErrors?: FieldError;
  cursor?: number;
  more?: boolean;
};

export type ProfileSettingsResponse = {
  pfpPresignData?: {
    uuid: string;
    presignedUrl: string;
    fields: Record<string, string>;
  };
  bannerPresignData?: {
    uuid: string;
    presignedUrl: string;
    fields: Record<string, string>;
  };
};
