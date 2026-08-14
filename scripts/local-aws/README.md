# Local AWS (MiniStack)

Runs the AWS services the app depends on — S3, SQS, SSM, container Lambdas — on
`localhost:4566`, with no AWS account and no signup.

[MiniStack](https://github.com/ministackorg/ministack) is MIT licensed and needs
no token. It replaced LocalStack here because LocalStack ended its free
Community edition on 2026-03-23; its remaining free tier requires an account and
prohibits commercial use.

## Start

```bash
pnpm db:up                          # postgres + ministack
./scripts/local-aws/bootstrap.sh    # buckets, queues, SSM params
```

Then add to `apps/web/.env`:

```
AWS_ENDPOINT_URL=http://localhost:4566
APP_ENV=development
```

Health check: `curl http://localhost:4566/_ministack/health`

## What this covers

| service | state |
|---|---|
| S3 (uploads-dev, processed, cdn) | created by bootstrap, CORS set for `localhost:3000` |
| SQS (discord-bot-dev + DLQ) | created by bootstrap |
| SSM params | created by bootstrap, throwaway values |
| Lambda | supported by MiniStack via the Lambda RIE, **not wired up here** |
| Rekognition | not emulated — set `REKOGNITION_STUB=true` |
| CloudFront | not needed locally; read from the `cdn` bucket directly |

## Not done yet

**Lambdas.** MiniStack runs `PackageType: Image` functions through the Lambda
RIE, but that needs the images built first, and the repo's images are `arm64` —
on an x86_64 machine they run under qemu emulation and will be slow. Register
them with `aws lambda create-function --package-type Image --code
ImageUri=...`, then add the S3 notification on `simpictures-uploads-dev`.

**Two things worth verifying before relying on this**, neither confirmed
upstream:

1. **Presigned POST.** `presignedUrl.service.ts` uses `createPresignedPost`;
   MiniStack documents presigned URLs but not POST policy signing.
2. **Direct S3 → Lambda notification.** Production uses a bucket
   `LambdaFunctionConfigurations` notification. MiniStack's README mentions S3
   *EventBridge* notifications, which is a different mechanism.

If either fails, the fallback is MinIO for S3 plus ElasticMQ for SQS, with the
Lambda RIE containers driven directly.

## Config placeholders

`config.schema.ts` requires 30 env vars. Outside a production build, missing
ones now fall back to dev placeholders so the app boots without ZeptoMail,
Brevo, IVAO or Vercel Edge Config credentials. Anything that actually calls
those services still fails at call time — by design.

One caveat: `NEXT_PUBLIC_*` values are inlined into the client bundle at build
time, so the placeholders only satisfy server-side validation. Set them in
`apps/web/.env` if you need the social links or Discord OAuth to render
correctly in the browser.

## Docker socket

The compose service mounts `/var/run/docker.sock` so MiniStack can start
containers for Lambda. That grants the container full control of the host Docker
daemon. Remove the mount if you only need S3, SQS and SSM — everything the
bootstrap script sets up works without it.

## Pinning

The image is pinned to `1.4.17`. The project ships releases close to daily, so
unpinned bumps are a realistic source of breakage. Bump deliberately.
