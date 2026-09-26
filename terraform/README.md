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
| `s3.tf` | 6 buckets with public-access block, ownership controls, SSE, CORS on uploads and processed, the uploads -> image-process notification, the CloudFront read policy on cdn, expiry on db-backups and gdpr-exports |
| `sqs.tf` | discord-bot queue + DLQ, redrive, queue policies |
| `lambda.tf` | image-process, gdpr-export, maintenance (DB backups + hourly clean-up), their roles and policies, the S3 invoke permission |
| `ecr.tf` | 4 repos, Lambda pull policies, lifecycle policies |
| `ecs.tf` | cluster, capacity providers, execution + task roles, discord-bot task definition and service |
| `cloudfront.tf` | cdn distribution, OAC, ACM certificate, WAF web ACL |
| `dns.tf` | the simpictures.com hosted zone and every record in it |
| `scheduler.tf` | backup and hourly schedules for maintenance, their role |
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
terraform init                  # once per checkout, points at the S3 state
terraform plan -out=prod.tfplan # read-only, always first
terraform apply prod.tfplan     # applies exactly what was reviewed
rm prod.tfplan
```

Read the summary line before confirming. `0 to destroy` or stop. A `must be
replaced` on an IAM role, Lambda, the ECS service or the distribution means
delete + create: downtime or broken deploys. Never `terraform destroy`.

### Adding a Lambda

`aws_lambda_function` needs an image to exist, and `data.aws_ecr_image.latest`
fails the whole plan for a repo that is missing or empty. The deploy role only
gets push rights once the function exists, so the first image is pushed by hand
with admin credentials:

```bash
terraform apply -target='aws_ecr_repository.this["<name>"]'

# from the repo root
aws ecr get-login-password --region eu-north-1 | docker login --username AWS --password-stdin 975050029876.dkr.ecr.eu-north-1.amazonaws.com
docker buildx build --platform linux/arm64 --provenance=false -f functions/<name>/Dockerfile -t 975050029876.dkr.ecr.eu-north-1.amazonaws.com/simpictures/<name>:bootstrap --push .

terraform apply
```

`--provenance=false` matters: buildx otherwise pushes an image index with an
attestation, which Lambda rejects. On an x86_64 machine the arm64 build runs
under emulation and takes a few minutes. After that the deploy workflow takes
over.

### Changes since the import

| date | change |
|---|---|
| 2026-09-26 | db-backup merged into `simpictures-maintenance`. Both schedules invoke it with `{"job":"backup"}` / `{"job":"hourly"}`, and so does `db-migrate.yml` before migrating. The db-backup function, role, policies, log group and console scheduler role were destroyed |
| 2026-09-26 | expiry on `simpictures-db-backups` (30 days) and `simpictures-gdpr-exports` (31 days, export links live 30) |

The old `simpictures/db-backup` ECR repo was dropped from state but still
exists. Delete it once the merge is on main:
`aws ecr delete-repository --force --repository-name simpictures/db-backup --region eu-north-1`.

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

### Where config lives

Each deployable reads its config from a different place. Locally every one of
them uses the `.env` next to it (`pnpm env:init` creates them).

| process | production source |
|---|---|
| `apps/web` | Vercel environment variables, validated by `apps/web/src/lib/config.schema.ts` at build and boot |
| `apps/discord-bot` | ECS task definition (`ecs.tf`): `PORT` and the queue URL inline, everything else from SSM as task secrets (`local.discord_bot_ssm_secrets`) |
| `functions/*` | SSM `/simpictures/*`, read at runtime; no env vars besides `NODE_ENV` |
| `packages/db` migrations | GitHub Actions secret `DATABASE_URL` (`db-migrate.yml`) |

SSM parameters per Lambda:

| function | parameters |
|---|---|
| image-process | `INGEST_KEY`, `CLOUDFRONT_CDN_DISTRIBUTION_ID`, `WEBSITE_BASE_URL_PROD`, `WEBSITE_BASE_URL_STAGING` |
| gdpr-export | `INGEST_KEY`, `DATABASE_URL`, `WEBSITE_BASE_URL_PROD`, `WEBSITE_BASE_URL_STAGING` |
| maintenance | `DATABASE_URL`, `DB_BACKUP_BUCKET` |

Values that live in two places and must match:

| value | copies |
|---|---|
| ingest key | SSM `INGEST_KEY` (Lambdas send it) and Vercel `INGEST_KEY` (web checks it) |
| bot API key | SSM `DISCORD_BOT_API_KEY` (bot's `WEBSITE_API_KEY`) and Vercel `DISCORD_BOT_API_KEY` |
| database URL | SSM `DATABASE_URL`, Vercel `DATABASE_URL`, GitHub secret `DATABASE_URL` |

Rotating one of these means updating every copy.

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
- **Stale IAM**: `simpictures-prod-deploy-policy` (its role, which trusted the
  old `simpictures-backend` repo, was deleted 2026-09-26);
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
CloudFront distribution for `CreateInvalidation` to hit, and the three Lambdas
with the uploads -> image-process notification.

Setup steps, seed accounts and ports are in the
[root README](../README.md#local-development). `pnpm ministack:bootstrap` runs
`terraform init` + `apply` here, and `terraform -chdir=terraform/local output
env` prints the values for `apps/web/.env`.

Files under `terraform/local/assets/` are uploaded to the cdn bucket at their
relative path (currently the default avatar).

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

### Running it

```bash
pnpm dev        # web, discord-bot and the Lambda dev servers (ports 9001-9003)
```

Each function has a `scripts/serve.ts`: an HTTP server that parses the
event, calls `handler(event)` and answers `200` with the result or `500` with
`{ errorType, errorMessage }`. It runs under `tsx watch`, so handler edits
reload without touching MiniStack. Env comes from `functions/*/.env`, see the
`.env.example` next to each.

The web app invokes the Lambdas whenever `AWS_ENDPOINT_URL` is set
(`lambdaAvailable()` in `apps/web/src/lib/awsLocal.ts`); without it, it logs
the manual `invoke` command as before.

Not covered locally:

- **Rekognition**: no emulator, `REKOGNITION_STUB=true` skips moderation.
- **maintenance schedules**: there is no scheduler locally, run a job with
  `pnpm --filter @simpictures/maintenance invoke -- --job hourly`. The
  `backup` job needs `pg_dump` on the host.
- **Lambda runtime limits** (memory, timeout, `/tmp`, cold start): test those in
  staging or by running the real image through MiniStack (`PackageType: Image`
  with the Docker socket mounted).

### Verified against MiniStack 1.5.13 source, not yet run

- `POST Object` (presigned POST) is implemented and fires
  `s3:ObjectCreated:Post` to Lambda targets (`services/s3.py`).
- Terraform's `<LambdaFunctionArn>` notification XML is accepted since 1.3.40.
- Lambda proxy mode and `CreateInvalidation` exist.

First real run may still surface gaps, most likely around CORS preflight on the
presigned POST or the `Compress`/policy fields the emulated CloudFront ignores.
