import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import handleValidationError from '@/lib/utils/handleValidationError';
import { gdprDownloadSchema } from '@/schemas/gdpr.schema';
import { requestGdprDownload } from '@/services/gdpr/download.service';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

const allowedFields = ['key', 'password'] as const;

export async function POST(req: NextRequest) {
  try {
    const { key, password, platform } = await req.json();
    const { ip, location } = requestInfo(req.headers);

    const blocked = await hasTooManyAttempts({
      ip,
      identifier: typeof key === 'string' ? key : undefined,
      types: ['gdpr_download'],
      limit: 10,
      hours: 2,
    });
    if (blocked) {
      const supportUuid = await addEvent(
        {
          type: 'gdpr_download',
          successful: false,
          ip,
          location,
          platform,
          identifier: typeof key === 'string' ? key : undefined,
          resultCode: 'rate_limited',
        },
        true,
      );
      return NextResponse.json(
        {
          message: `Too many attempts. ${supportUuid}`,
        } satisfies ApiResponse,
        { status: 429 },
      );
    }

    const validation = gdprDownloadSchema.safeParse({
      key,
      password,
      platform,
    });
    if (!validation.success) {
      await addEvent({
        type: 'gdpr_download',
        successful: false,
        ip,
        location,
        platform,
        identifier: typeof key === 'string' ? key : undefined,
        resultCode: 'validation_failed',
      });
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await requestGdprDownload(
      validation.data.key,
      validation.data.password,
    );

    if (error) {
      const failEvent = (
        resultCode:
          | 'request_not_found'
          | 'not_ready'
          | 'expired'
          | 'already_downloaded'
          | 'invalid_password',
        userId?: number,
      ) =>
        addEvent({
          type: 'gdpr_download',
          successful: false,
          ip,
          location,
          platform,
          userId,
          identifier: validation.data.key,
          resultCode,
        });

      switch (error.reason) {
        case 'RequestNotFound':
          await failEvent('request_not_found');
          return NextResponse.json(
            { message: 'This link is not valid.' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'NotReady':
          await failEvent('not_ready', error.userId);
          return NextResponse.json(
            {
              message:
                'Your export is still being prepared. Please try again later.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'Expired':
          await failEvent('expired', error.userId);
          return NextResponse.json(
            { message: 'This link has expired.' } satisfies ApiResponse,
            { status: 410 },
          );
        case 'AlreadyDownloaded':
          await failEvent('already_downloaded', error.userId);
          return NextResponse.json(
            {
              message:
                'This export has already been downloaded. Contact support@simpictures.com if you need a new one.',
            } satisfies ApiResponse,
            { status: 410 },
          );
        case 'InvalidPassword':
          await failEvent('invalid_password', error.userId);
          return NextResponse.json(
            {
              fieldErrors: { password: 'Incorrect password' },
            } satisfies ApiResponse,
            { status: 401 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    await addEvent({
      type: 'gdpr_download',
      successful: true,
      ip,
      location,
      platform,
      userId: data.userId,
      identifier: validation.data.key,
      resultCode: 'downloaded',
    });

    return NextResponse.json({ data: { url: data.url } } satisfies ApiResponse);
  } catch (error) {
    console.error('Error processing GDPR download:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
