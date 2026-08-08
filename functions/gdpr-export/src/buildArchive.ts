import { PassThrough, Readable } from 'stream';
import { Archiver, EntryData, ZipArchive } from 'archiver';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import type { ExportedData } from './queries';

const s3 = new S3Client({ region: process.env.AWS_REGION ?? 'eu-north-1' });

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
  archive: Archiver,
  source: Buffer | Readable,
  name: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const onEntry = (entry: EntryData) => {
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
  const archive = new ZipArchive({ zlib: { level: 6 } });
  const archiveStream = new PassThrough();
  archive.pipe(archiveStream);
  archive.on('error', (err: Error) => archiveStream.destroy(err));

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

  // v2 originals live flat (uuid.jpg, no directory) in the processed
  // bucket, pre-watermark and pre-optimize, unlike the published cdn copy
  const images: ImageSource[] = data.pictureImages.map(
    ({ key, storageVersion }) => ({
      bucket: PROCESSED_BUCKET,
      key: `pictures/v${storageVersion}/${key}.jpg`,
      archivePath: `images/pictures/${key}.jpg`,
    }),
  );
  if (data.pfp) {
    images.push({
      bucket: PROCESSED_BUCKET,
      key: `avatars/v${data.pfpStorageVersion}/${data.pfp}.jpg`,
      archivePath: 'images/avatar.jpg',
    });
  }
  if (data.banner) {
    images.push({
      bucket: PROCESSED_BUCKET,
      key: `banners/v${data.bannerStorageVersion}/${data.banner}.jpg`,
      archivePath: 'images/banner.jpg',
    });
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
