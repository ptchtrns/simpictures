import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import handleValidationError from '@/lib/utils/handleValidationError';
import { triggerGdprExportSchema } from '@/schemas/gdpr.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import { triggerGdprExport } from '@/services/gdpr/triggerExport.service';
import { addEvent } from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';
import { getConfig } from '@/lib/config';

const allowedFields = ['username', 'passphrase'] as const;

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsModerator(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [configError, config] = getConfig();
    if (configError) {
      return NextResponse.json(
        { message: 'Service misconfigured' } satisfies ApiResponse,
        { status: 503 },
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

    const { ip, location } = requestInfo(req.headers);

    console.log(config.GDPR_EXPORT_PASSPHRASE);

    if (validation.data.passphrase !== config.GDPR_EXPORT_PASSPHRASE) {
      await addEvent({
        type: 'gdpr_export_trigger',
        successful: false,
        ip,
        location,
        userId: user.id,
        identifier: validation.data.username,
        resultCode: 'invalid_passphrase',
      });
      return NextResponse.json(
        {
          fieldErrors: { passphrase: 'Incorrect passphrase' },
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error] = await triggerGdprExport(validation.data.username, user);
    if (error) {
      switch (error.reason) {
        case 'UserNotFound':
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
