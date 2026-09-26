# Terraform

Two independent roots, nothing shared on purpose:
- `prod/`: the live AWS account (975050029876, eu-north-1), imported from
  click-ops on 2026-09-19. State in `s3://simpictures-tfstate`, versioned.
- `local/`: MiniStack for development, throwaway local state. Applied by
  `pnpm ministack:bootstrap`, see the [root README](../README.md#local-development).

Terraform >= 1.10 (`use_lockfile`). OpenTofu works too.

## Working on prod

```bash
cd terraform/prod
terraform init                    # once per checkout
terraform plan -out=prod.tfplan   # always first, read-only
terraform apply prod.tfplan && rm prod.tfplan
```

Stop unless the plan says `0 to destroy`. `must be replaced` on an IAM role,
Lambda, the ECS service or the distribution means downtime or broken deploys.
Never run `terraform destroy`, and keep imported names, paths and console
suffixes as they are: renaming recreates.

CI owns code, Terraform owns shape: Lambdas ignore `image_uri` and the ECS
service ignores `task_definition`, so deploy workflows never fight a plan.

Not managed on purpose: SSM SecureStrings and access keys (plaintext in state),
Postgres, Vercel, account administration. Everything else non-obvious is
commented in the `.tf` file it concerns.
