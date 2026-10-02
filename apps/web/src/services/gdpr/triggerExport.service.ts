import 'server-only';

import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import { lambdaAvailable, localAwsConfig } from '@/lib/awsLocal';
import { selectUserByIdentifier } from '@/db/queries/users';
import { insertGdprExportRequest } from '@/db/queries/gdprExportRequests';
import auditLogger from '@/services/auditLogger.service';
import type { SessionUserRow } from '@/db/queries/sessions';

const EXPORT_REQUEST_TTL_DAYS = 30;

export async function triggerGdprExport(
  username: string,
  moderator: SessionUserRow,
) {
  const targetUser = await selectUserByIdentifier(username);
  if (!targetUser) return err({ reason: 'UserNotFound' as const });

  const expiresAt = new Date(
    Date.now() + EXPORT_REQUEST_TTL_DAYS * 24 * 60 * 60 * 1000,
  );
  const requestId = await insertGdprExportRequest(
    targetUser.id,
    moderator.id,
    expiresAt,
  );

  await auditLogger({
    action: 'user.gdpr_export_request',
    targetType: 'user',
    targetId: targetUser.id,
    actorId: moderator.id,
    metadata: { username: targetUser.username },
  });

  const [configError, env] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  if (!lambdaAvailable(env.APP_ENV)) {
    console.log(
      'A GDPR export was requested. To manually invoke the export function, you can use the following command:',
      `pnpm --filter @simpictures/gdpr-export invoke -- --request-id ${requestId}`,
    );
    return ok({ requestId });
  }

  const lambda = new LambdaClient({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
    ...localAwsConfig(),
  });

  await lambda.send(
    new InvokeCommand({
      FunctionName: env.GDPR_EXPORT_LAMBDA_ARN,
      InvocationType: 'Event',
      Payload: Buffer.from(
        JSON.stringify({ request_id: requestId, environment: env.APP_ENV }),
      ),
    }),
  );

  return ok({ requestId });
}
