import { PassThrough, Readable } from 'stream';
import archiver from 'archiver';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import type { ExportedData } from './queries';

const s3 = new S3Client({ region: process.env.AWS_REGION ?? 'eu-north-1' });

const MEDIA_BUCKET = 'simpictures-media';
const PFP_BUCKET = 'simpictures-pfp';
const BANNER_BUCKET = 'simpictures-banner';
const CDN_BUCKET = 'simpictures-cdn';
const PROCESSED_BUCKET = 'simpictures-processed';

interface ImageSource {
  bucket: string;
  key: string;
  archivePath: string;
}

/**
 * Appends one entry and resolves when archiver has fully consumed it, so at
 * most one image is in flight at a time and memory stays flat regardless of
 * how many pictures the user has.
 */
function appendAndWait(
  archive: archiver.Archiver,
  source: Buffer | Readable,
  name: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const onEntry = (entry: archiver.EntryData) => {
      if (entry.name !== name) return;
      archive.off('entry', onEntry);
      archive.off('error', onError);
      resolve();
    };
    const onError = (err: Error) => {
      archive.off('entry', onEntry);
      reject(err);
    };
    archive.on('entry', onEntry);
    archive.once('error', onError);
    archive.append(source, { name });
  });
}

export async function buildArchive(
  data: ExportedData,
  destinationBucket: string,
  destinationKey: string,
): Promise<void> {
  const archive = archiver('zip', { zlib: { level: 6 } });
  const archiveStream = new PassThrough();
  archive.pipe(archiveStream);
  archive.on('error', (err) => archiveStream.destroy(err));

  const upload = new Upload({
    client: s3,
    params: {
      Bucket: destinationBucket,
      Key: destinationKey,
      Body: archiveStream,
      ContentType: 'application/zip',
    },
  });
  const uploadDone = upload.done();

  for (const [name, rows] of Object.entries(data.datasets)) {
    await appendAndWait(
      archive,
      Buffer.from(JSON.stringify(rows, null, 2)),
      `data/${name}.json`,
    );
  }

  const images: ImageSource[] = data.pictureImages.flatMap(
    ({ key, storageVersion }) =>
      storageVersion === 2
        ? [
            {
              bucket: CDN_BUCKET,
              key: `pictures/v2/${key}/full.jpg`,
              archivePath: `images/pictures/${key}.jpg`,
            },
            // pre-watermark, pre-optimize original kept flat (uuid.jpg, no
            // directory) unlike the published cdn copy
            {
              bucket: PROCESSED_BUCKET,
              key: `pictures/v2/${key}.jpg`,
              archivePath: `images/pictures/${key}-original.jpg`,
            },
          ]
        : [
            {
              bucket: MEDIA_BUCKET,
              key: `${key}.jpg`,
              archivePath: `images/pictures/${key}.jpg`,
            },
          ],
  );
  if (data.pfp) {
    images.push(
      data.pfpStorageVersion === 2
        ? {
            bucket: CDN_BUCKET,
            key: `avatars/v2/${data.pfp}/full.jpg`,
            archivePath: 'images/avatar.jpg',
          }
        : {
            bucket: PFP_BUCKET,
            key: `${data.pfp}.jpg`,
            archivePath: 'images/avatar.jpg',
          },
    );
  }
  if (data.banner) {
    images.push(
      data.bannerStorageVersion === 2
        ? {
            bucket: CDN_BUCKET,
            key: `banners/v2/${data.banner}/full.jpg`,
            archivePath: 'images/banner.jpg',
          }
        : {
            bucket: BANNER_BUCKET,
            key: `${data.banner}.jpg`,
            archivePath: 'images/banner.jpg',
          },
    );
  }

  const missing: string[] = [];
  for (const image of images) {
    let body: Readable;
    try {
      const object = await s3.send(
        new GetObjectCommand({ Bucket: image.bucket, Key: image.key }),
      );
      if (!object.Body) throw new Error('Empty body');
      body = object.Body as Readable;
    } catch (error) {
      console.warn(
        `Skipping s3://${image.bucket}/${image.key}: ${(error as Error).message}`,
      );
      missing.push(`${image.archivePath} (s3://${image.bucket}/${image.key})`);
      continue;
    }
    await appendAndWait(archive, body, image.archivePath);
  }

  if (missing.length > 0) {
    await appendAndWait(
      archive,
      Buffer.from(
        `The following files could not be retrieved:\n${missing.join('\n')}\n`,
      ),
      'missing-files.txt',
    );
  }

  await archive.finalize();
  await uploadDone;
}
