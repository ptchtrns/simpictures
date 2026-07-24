export interface GdprExportPayload {
  request_id: string;
  environment: string;
}

export interface IngestPayload {
  request_id: string;
  processing_failed?: boolean;
  failure_reason?: string;
}
