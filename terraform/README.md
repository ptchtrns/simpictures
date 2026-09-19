# Terraform

Two independent roots. Nothing is shared between them on purpose: prod is an
import of what exists in AWS, local is the smallest MiniStack setup the app
needs, and the two drift apart in every dimension that matters (IAM, images,
CloudFront, DNS).

```
terraform/
├── prod/    account 975050029876, eu-north-1, state in s3://simpictures-tfstate
└── local/   MiniStack on localhost:4566, throwaway local state
```

Terraform >= 1.10 is required (`use_lockfile` backend option, `import` blocks
with `for_each`). On Arch: `sudo pacman -S terraform`. OpenTofu works too.

## prod

### What is managed

| file | resources |
|---|---|
| `s3.tf` | 6 buckets with public-access block, ownership controls, SSE, CORS on uploads and processed, the uploads -> image-process notification, the CloudFront read policy on cdn |
| `sqs.tf` | discord-bot queue + DLQ, redrive, queue policies |
| `lambda.tf` | image-process, gdpr-export, db-backup, their roles and policies, the S3 invoke permission |
| `ecr.tf` | 4 repos, Lambda pull policies, lifecycle policies |
| `ecs.tf` | cluster, capacity providers, execution + task roles, discord-bot task definition and service |
| `cloudfront.tf` | cdn distribution, OAC, ACM certificate, WAF web ACL |
| `dns.tf` | the simpictures.com hosted zone and every record in it |
| `scheduler.tf` | db-backup schedule and its role |
| `ssm.tf` | all String parameters |
| `iam.tf` | GitHub OIDC provider, `simpictures-deploy` role, `simpictures-prod-app` user |
| `logs.tf` | 4 log groups |
| `sns.tf` | alert topic |

Every resource name, path and console-generated suffix is kept as is
(`simpictures-image-process-prod-role-jk14p1co`,
`AWSLambdaBasicExecutionRole-439bf207-...`). Renaming any of them means
recreate, and recreating an IAM role or a Lambda breaks deploys.

### Imported 2026-09-19

Everything above was imported from the live account with `import` blocks
(124 resources, 0 destroyed) and the block file removed afterwards. State is in
`s3://simpictures-tfstate/prod/terraform.tfstate`, bucket versioning enabled.

Changes made on that first apply, on purpose:

| change | why |
|---|---|
| versioning on `simpictures-tfstate` | the only recovery path for a broken state file |
| `retention_in_days = 30` on the 4 log groups | none had retention, logs grew forever |
| `aws_ecr_lifecycle_policy` on the 4 repos, keep 10 | repos held 40-70 SHA-tagged images each |
| `simpictures-discord-bot-prod` redrive -> `-prod-dlq` | the live redrive pointed at `simpictures-discord-bot-dlq`, which did not exist, so nothing ever reached the DLQ |
| `simpictures-deploy` trust: duplicate `sub` entry collapsed | same condition listed twice |

### Day to day

```bash
cd terraform/prod
terraform plan            # read-only, always first
terraform apply           # prompts, shows the plan again
```

Read the summary line before confirming. `0 to destroy` or stop. A `must be
replaced` on an IAM role, Lambda, the ECS service or the distribution means
delete + create: downtime or broken deploys. Never `terraform destroy`.

### Coexistence with GitHub Actions

CI owns code, Terraform owns shape.

- `aws_lambda_function.*` ignore `image_uri`. `update-function-code` in the
  deploy workflows never conflicts with Terraform.
- `aws_ecs_service.discord_bot` ignores `task_definition`; CI points the service
  at the revision it registers.
- `aws_ecs_task_definition.discord_bot` has `track_latest = true` and reads its
  image from the newest ACTIVE revision, so a CI deploy leaves the plan clean. A
  change to the task shape in Terraform (env, secrets, cpu) registers a new
  revision that the next CI deploy inherits, because the workflow renders from
  `describe-task-definition` of the family.

### Deliberately not managed

| thing | why |
|---|---|
| SSM SecureStrings (`DATABASE_URL`, `INGEST_KEY`, `DISCORD_TOKEN_PRODUCTION`, `DISCORD_BOT_API_KEY`) | managing them puts plaintext in state |
| `simpictures-prod-app` access key | same |
| SNS email subscription, Cost Explorer budgets | personal e-mail addresses would land in git |
| Default VPC, subnets, default security group | read through data sources; owning them is a liability |
| Postgres | external, not in this account |
| Everything `-staging` and `-dev` in AWS | see cleanup list |
| Vercel (web app, Edge Config) | different provider |
| `admins` / `control_pictures` IAM groups, `nikolai-admin` | account administration, not app infra |

### ECS and CloudFormation

The cluster and service were created by the ECS console, which manages them
through two CloudFormation stacks (`Infra-ECS-Cluster-simpictures-469b92bd`,
`ECS-Console-V2-Service-discord-bot-prod-simpictures-dcaecd6f`). Importing into
Terraform does not detach them: **deleting either stack deletes the cluster or
service.** Leave the stacks alone. If you want them gone, first update each
stack with `DeletionPolicy: Retain` on its resource, then delete the stack.

### Cleanup candidates found during the inventory

Not touched by this config. Each is a separate decision.

- **Staging exists in AWS but nothing deploys it**: `simpictures-image-process-staging`,
  `simpictures-gdpr-export-staging`, `discord-bot-staging` (desired count 0),
  their ECR repos, roles, queues and `simpictures-uploads-staging`. The
  `simpictures-deploy` policy and the `*_STAGING` SSM parameters still reference
  them. `WEBSITE_BASE_URL_STAGING` must stay: image-process reads it at startup.
- **Pre-MiniStack dev resources**: `simpictures-uploads-dev` bucket,
  `simpictures-discord-bot-dev` queue, IAM users `simpictures-dev`,
  `simpictures-dev-app`, `simpictures-dev-discord-bot` (last key use June/July
  2026) and their policies. Redundant once `terraform/local` is in use.
- **Stale IAM**: `simpictures-prod-deploy-role` (trusts the old
  `simpictures-backend` repo, last used 2026-02-21) and its policy;
  `simpictures-image-process-role-y90dhmdx` (function gone); user
  `simpictures-prod-discord-bot` (no keys, only referenced by the SQS queue
  policy); `simpictures-discord-bot-production-rolePolicy` and five
  `AWSLambdaBasicExecutionRole-*` policies with zero attachments.
- **Stale references inside managed policies**, kept verbatim so the import is a
  no-op: `gdpr-s3` grants read on `simpictures-media/-pfp/-banner`;
  `simpictures-prod-app-policy` grants invalidation on distribution
  `E2NLHXE0AT83D2`. Both targets no longer exist.
- **ECR** `simpictures-backend` (2025, 7 images), **log group**
  `/aws/lambda/simpictures-image-process`, five **OACs** for deleted buckets,
  six **FAILED ACM certificates** for cdn.simpictures.com in us-east-1.
- **DNS** `mail._domainkey.simpictures.com TXT "k=rs"` is a truncated DKIM
  record. Harmless (Purelymail signs with `purelymail1-3._domainkey`) but wrong.
- **Security groups**: the Fargate task uses the default SG. It has no inbound
  need at all, a dedicated egress-only SG would be tighter.

## local

`terraform/local` creates in MiniStack what the app expects to find: the five
buckets, the discord-bot queue + DLQ, the SSM parameters the Lambdas read, a
CloudFront distribution for `CreateInvalidation` to hit, and the two Lambdas
with the uploads -> image-process notification.

```bash
pnpm local:up           # postgres + ministack
pnpm ministack:bootstrap   # terraform init + apply in terraform/local
terraform -chdir=terraform/local output env   # values for apps/web/.env
```

`pnpm ministack:reset` wipes MiniStack and re-applies. State is local and gitignored;
losing it costs nothing.

### How Lambda triggering works locally

Production and local share the wiring, only the executor differs.

```
browser ──presigned POST──▶ S3 simpictures-uploads-dev (MiniStack)
                                   │ s3:ObjectCreated:Post
                                   ▼
                         Lambda simpictures-image-process-dev (MiniStack)
                                   │ proxy mode: HTTP POST, body = event
                                   ▼
                  http://host.docker.internal:9001/invoke  (host)
                                   │
                          tsx watch functions/image-process  ──▶ handler(event)
                                   │ S3/SSM/CloudFront via AWS_ENDPOINT_URL=localhost:4566
                                   └─▶ POST http://localhost:3000/api/v1/pictures/ingest
```

The Lambdas are registered with `MINISTACK_LAMBDA_PROXY_URL` in their
environment, MiniStack's "bring your own container" mode. MiniStack forwards
every invocation (S3 notification or an `Invoke` from the web app) to that URL
and returns the JSON response. This was chosen over running the real container
images because:

- the images are arm64; on x86_64 they would run under qemu,
- the handler runs from source with hot reload, no build/push cycle,
- the host process already has Postgres, the web app and the SDK env in reach,
- no Docker socket has to be mounted into MiniStack.

What the dev server has to do is small: listen on a port, parse the JSON body,
call `handler(event)`, reply `200` with the result or `500` with
`{ errorType, errorMessage }`. MiniStack passes the function name, ARN, request
id and deadline as `X-Amzn-Lambda-*` headers. Timeouts follow the function's
`Timeout` (360 s here).

Environment for the dev servers:

```
AWS_REGION=eu-north-1
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test
AWS_ENDPOINT_URL=http://localhost:4566      # picked up by every SDK v3 client
NODE_ENV=development                        # selects WEBSITE_BASE_URL (dev)
WEBSITE_BASE_URL=http://localhost:3000
REKOGNITION_STUB=true                       # no emulator for Rekognition
```

`INGEST_KEY`, `DATABASE_URL`, `CLOUDFRONT_CDN_DISTRIBUTION_ID` and the other
base URLs come from MiniStack SSM, created by this root.

### Still to do in the app

Not part of this pass. Each is a small change.

1. **Dev servers.** `functions/image-process/scripts/serve.ts` and
   `functions/gdpr-export/scripts/serve.ts` (ports 9001, 9002), plus `serve`
   scripts in their `package.json`. The existing `invoke.ts` scripts stay
   useful for one-shot runs.
2. **Invoke through the emulator.** `watermark.service.ts` and
   `triggerExport.service.ts` skip the Lambda call unless `APP_ENV` is
   production/staging and their `LambdaClient` does not spread
   `localAwsConfig()`. Make them invoke whenever `AWS_ENDPOINT_URL` is set.
3. **CDN URLs.** `packages/shared/src/urls.ts` hardcodes
   `https://cdn.simpictures.com`, so locally processed pictures are stored in
   the `simpictures-cdn` bucket but never displayed. A `NEXT_PUBLIC_CDN_BASE_URL`
   defaulting to the real CDN, set to
   `http://localhost:4566/simpictures-cdn` locally, fixes that. `next.config.ts`
   `remotePatterns` needs the localhost entry as well.
4. **Rekognition** stays stubbed. `functions/image-process/src/rekognition.ts`
   pins `eu-central-1` and MiniStack has no Rekognition.
5. **db-backup** is not registered locally: it shells out to `pg_dump` against
   the prod database URL and has no local use.

### Verified against MiniStack 1.5.13 source, not yet run

- `POST Object` (presigned POST) is implemented and fires
  `s3:ObjectCreated:Post` to Lambda targets (`services/s3.py`).
- Terraform's `<LambdaFunctionArn>` notification XML is accepted since 1.3.40.
- Lambda proxy mode and `CreateInvalidation` exist.

First real run may still surface gaps, most likely around CORS preflight on the
presigned POST or the `Compress`/policy fields the emulated CloudFront ignores.
