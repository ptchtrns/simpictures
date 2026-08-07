import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getConfig } from '@/lib/config';
import { safeCompare } from '@/lib/utils/safeCompare';
import { gdprIngestSchema } from '@/schemas/gdpr.schema';
import { handleGdprExportReady } from '@/services/gdpr/exportReady.service';

export async function POST(req: NextRequest) {
  try {
    const [configError, config] = getConfig();
    if (configError) {
      return NextResponse.json(
        { message: 'Service misconfigured' } satisfies ApiResponse,
        { status: 503 },
      );
    }

    const apiKey = req.headers.get('x-api-key');
    if (!apiKey || !safeCompare(apiKey, config.INGEST_KEY)) {
      return NextResponse.json(
        { message: 'Unauthorized' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const body = await req.json();
    const validation = gdprIngestSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { message: 'Invalid payload' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    if (validation.data.processing_failed) {
      console.error(
        `GDPR export ${validation.data.request_id} failed: ${validation.data.failure_reason}`,
      );
      return NextResponse.json({} satisfies ApiResponse);
    }

    const [error] = await handleGdprExportReady(validation.data.request_id);
    if (error) {
      return NextResponse.json(
        { message: 'Request not found' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error processing GDPR export ingest:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
