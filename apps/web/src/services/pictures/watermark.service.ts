import 'server-only';

import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import type { WatermarkConfig } from '@/schemas/picture.schema';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  updatePictureWatermark,
} from '@/db/queries/pictures';

export async function applyWatermark(
  id: number,
  config: WatermarkConfig,
  user: SessionUser,
) {
  const { x, y, scale, opacity, variant } = config;

  const picture = await selectPictureById(id);

  if (!picture) return err({ reason: 'PictureNotFound' as const });
  if (picture.user_id !== user.id) return err({ reason: 'Forbidden' as const });
  if (picture.watermark !== undefined && picture.watermark !== null)
    return err({ reason: 'AlreadyWatermarked' as const });

  await updatePictureWatermark(id, { x, y, scale, opacity, variant });

  if (process.env.APPLICATION_ENVIRONMENT !== 'prod') {
    console.log(
      'A watermark is being applied. To manually invoke image processing function, you can use the following command:',
      `pnpm --filter @simpictures/image-process invoke -- --watermark --image ${picture.image} --x ${x} --y ${y} --scale ${scale} --opacity ${opacity} --variant ${variant}`,
    );
    return ok(undefined);
  }

  const [configError, env] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const lambda = new LambdaClient({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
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
