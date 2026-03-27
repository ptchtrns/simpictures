export type FieldError = Record<string, string>;

export type ApiResponse<T = unknown> = {
  success: boolean;
  message?: string;
  data?: T;
  fieldErrors?: FieldError;
  cursor?: number;
  more?: boolean;
  timestamp: string;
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
