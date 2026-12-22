import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import handleValidationError from '@/lib/utils/handleValidationError';
import { triggerGdprExportSchema } from '@/schemas/gdpr.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { triggerGdprExport } from '@/services/gdpr/triggerExport.service';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';
import { identityCheckResponse } from '@/lib/utils/identityCheck';

const allowedFields = ['username'] as const;

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsAdmin(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const identityCheck = await identityCheckResponse(user);
    if (identityCheck) return identityCheck;

    const { ip, location } = requestInfo(req.headers);

    /*
     * Bucketed by the admin and counting successes too: every export writes an
     * archive of someone's personal data, so the volume one account can order
     * is the thing being limited, not failed attempts.
     */
    const blocked = await hasTooManyAttempts({
      userId: user.id,
      types: ['gdpr_export_trigger'],
      limit: 5,
      hours: 2,
      includeSuccessful: true,
    });

    if (blocked) {
      const supportUuid = await addEvent(
        {
          type: 'gdpr_export_trigger',
          successful: false,
          ip,
          location,
          userId: user.id,
          resultCode: 'rate_limited',
        },
        true,
      );
      return NextResponse.json(
        {
          message: `Too many exports requested. ${supportUuid}`,
        } satisfies ApiResponse,
        { status: 429 },
      );
    }

    const body = await req.json();
    const validation = triggerGdprExportSchema.safeParse(body);
    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await triggerGdprExport(validation.data.username, user);
    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
          await addEvent({
            type: 'gdpr_export_trigger',
            successful: false,
            ip,
            location,
            userId: user.id,
            identifier: validation.data.username,
            resultCode: 'user_not_found',
          });
          return NextResponse.json(
            {
              fieldErrors: { username: 'User not found' },
            } satisfies ApiResponse,
            { status: 404 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    await addEvent({
      type: 'gdpr_export_trigger',
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: validation.data.username,
      resultCode: 'triggered',
    });

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error triggering GDPR export:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
