# Terraform — DRAFT

Nothing in here has been initialised, planned, imported or applied. No AWS
resource has been created, modified or read into state. It is a config draft
written from the read-only inventory in `.local-notes/terraform/inventory.md`.

## Layout

Flat, prod only. Staging exists in AWS (ECS service, 2 Lambdas, SQS + DLQ,
uploads bucket) but is out of scope for this pass.

```
terraform/prod/
├── versions.tf     provider + backend (backend commented out)
├── providers.tf    eu-north-1, plus us-east-1 alias for ACM
├── variables.tf
├── data.tf         default VPC/subnets/SG — read, never owned
├── ecr.tf          4 repos + NEW lifecycle policies
├── s3.tf           5 buckets + NEW lifecycle rules + uploads→lambda notification
├── sqs.tf          discord-bot prod queue + DLQ
├── logs.tf         4 log groups + NEW 30-day retention
├── lambda.tf       3 functions + roles + S3 invoke permission
├── ecs.tf          cluster, task def, service
├── cloudfront.tf   the one live distribution
├── scheduler.tf    EventBridge Scheduler for db-backup
├── ssm.tf          String params only (SecureStrings deliberately excluded)
├── iam.tf          GitHub OIDC provider + deploy role
└── imports.tf      import blocks, all commented out
```

## Before this can be applied

The draft is structurally complete but factually incomplete. Do not run
`terraform apply` against it as-is — several resources would be created with
guessed attributes, and the IAM ones would be created *without* their policies,
which would break deploys.

Unknowns marked `TODO` in the files:

- IAM policy bodies: `simpictures-deploy-policy`, the three Lambda service-role
  policies, the discord-bot task role policy
- CloudFront: ACM certificate ARN, origin access (OAI vs OAC), real cache policy
- S3: public access blocks, bucket policies, CORS on the uploads bucket
- SQS: real visibility timeout / retention
- Scheduler: real cron expression, timezone, and the execution role's real name
- OIDC provider thumbprint
- Lambda permission statement id

The fastest way to fill these is the plan loop: uncomment one import block, run
`terraform plan -generate-config-out=generated.tf`, copy the real values across,
repeat until the group plans clean.

## Deliberate exclusions

| thing | why |
|---|---|
| SSM SecureString params | importing them writes plaintext secrets into state |
| Default VPC / subnets / default SG | data sources; owning them risks the account's default networking |
| `ecsTaskExecutionRole` | AWS-managed default name, shared |
| 5 dangling CloudFront distributions | origin buckets deleted; delete by hand, don't import |
| `simpictures-prod-deploy-role` | last used 2026-02-21, believed stale |
| `/aws/lambda/simpictures-image-process` log group | function no longer exists |
| Postgres | external (no RDS in the account) |
| Everything `-staging` | out of scope this pass |
| Vercel (web app, Edge Config) | different provider, not attempted |

## Coexistence with CI

GitHub Actions owns image tags. Terraform owns shape. The `ignore_changes`
blocks on `aws_lambda_function.image_uri`, `aws_ecs_task_definition`
`.container_definitions` and `aws_ecs_service.task_definition` are what keep an
apply from rolling back a deploy — don't remove them without moving deploys into
Terraform first.
