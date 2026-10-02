import 'server-only';

import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { getConfig } from '@/lib/config';
import { lambdaAvailable, localAwsConfig } from '@/lib/awsLocal';
import { ok, err } from '@/lib/utils/result';
import type { WatermarkConfig } from '@/schemas/watermark.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureWatermark,
} from '@/db/queries/pictures';

export async function applyWatermark(
  id: number,
  config: WatermarkConfig,
  user: SessionUserRow,
) {
  const { x, y, scale, opacity, variant } = config;

  const picture = await selectPictureById(id);

  if (!picture) return err({ reason: 'PictureNotFound' as const });
  if (picture.userId !== user.id) return err({ reason: 'Forbidden' as const });
  if (picture.watermark!) return err({ reason: 'AlreadyWatermarked' as const });
  // Watermarking moves the picture through 'processing' and the ingest leaves
  // it as a draft, so allowing it on anything else would silently pull a
  // queued picture out of screening, or unpublish an accepted one.
  if (picture.status !== 'draft')
    return err({ reason: 'NotEditable' as const });

  await updatePictureWatermark(id, { x, y, scale, opacity, variant });

  const [configError, env] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  if (!lambdaAvailable(env.APP_ENV)) {
    console.log(
      'A watermark is being applied. To manually invoke image processing function, you can use the following command:',
      `pnpm --filter @simpictures/image-process invoke -- --watermark --image ${picture.image} --x ${x} --y ${y} --scale ${scale} --opacity ${opacity} --variant ${variant}`,
    );
    return ok(undefined);
  }

  const lambda = new LambdaClient({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
    ...localAwsConfig(),
  });

  const command = new InvokeCommand({
    FunctionName: env.IMAGE_PROCESS_LAMBDA_ARN,
    InvocationType: 'Event',
    Payload: Buffer.from(
      JSON.stringify({ image: picture.image, x, y, scale, opacity, variant }),
    ),
  });

  await lambda.send(command);

  return ok(undefined);
}
