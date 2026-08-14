import 'server-only';

/*
 * Local development points the AWS SDK at MiniStack instead of real AWS. Both
 * helpers return an empty object unless AWS_ENDPOINT_URL is set, so production
 * client construction is byte-for-byte what it was before.
 */

export function localAwsConfig() {
  const endpoint = process.env.AWS_ENDPOINT_URL;
  return endpoint ? { endpoint } : {};
}

/*
 * S3 additionally needs path-style addressing: virtual-host style would resolve
 * `simpictures-uploads-dev.localhost`, which no emulator serves. This also
 * decides the URL shape that createPresignedPost hands to the browser.
 */
export function localS3Config() {
  const endpoint = process.env.AWS_ENDPOINT_URL;
  return endpoint ? { endpoint, forcePathStyle: true } : {};
}
