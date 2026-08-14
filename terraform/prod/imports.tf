# Import blocks — ALL COMMENTED OUT.
#
# Nothing here has been run. Uncomment one group at a time, run
# `terraform plan`, and fix the config until that group plans clean before
# moving to the next. Order is low blast radius first.
#
# `terraform plan -generate-config-out=generated.tf` on an uncommented block is
# the fastest way to get the real attribute values this draft marks as TODO.

# --- 1. stateless leaves -----------------------------------------------------
# import { to = aws_ecr_repository.this["simpictures/image-process-prod"], id = "simpictures/image-process-prod" }
# import { to = aws_ecr_repository.this["simpictures/gdpr-export-prod"],   id = "simpictures/gdpr-export-prod" }
# import { to = aws_ecr_repository.this["simpictures/discord-bot-prod"],   id = "simpictures/discord-bot-prod" }
# import { to = aws_ecr_repository.this["simpictures/db-backup"],          id = "simpictures/db-backup" }

# import { to = aws_s3_bucket.this["uploads"],      id = "simpictures-uploads-prod" }
# import { to = aws_s3_bucket.this["processed"],    id = "simpictures-processed" }
# import { to = aws_s3_bucket.this["cdn"],          id = "simpictures-cdn" }
# import { to = aws_s3_bucket.this["gdpr_exports"], id = "simpictures-gdpr-exports" }
# import { to = aws_s3_bucket.this["db_backups"],   id = "simpictures-db-backups" }

# import { to = aws_sqs_queue.discord_bot,     id = "https://sqs.eu-north-1.amazonaws.com/975050029876/simpictures-discord-bot-prod" }
# import { to = aws_sqs_queue.discord_bot_dlq, id = "https://sqs.eu-north-1.amazonaws.com/975050029876/simpictures-discord-bot-prod-dlq" }

# import { to = aws_cloudwatch_log_group.this["image_process"], id = "/aws/lambda/simpictures-image-process-prod" }
# import { to = aws_cloudwatch_log_group.this["gdpr_export"],   id = "/aws/lambda/simpictures-gdpr-export-prod" }
# import { to = aws_cloudwatch_log_group.this["db_backup"],     id = "/aws/lambda/simpictures-db-backup" }
# import { to = aws_cloudwatch_log_group.this["discord_bot"],   id = "/ecs/simpictures-discord-bot-prod" }

# --- 2. IAM ------------------------------------------------------------------
# import { to = aws_iam_openid_connect_provider.github, id = "arn:aws:iam::975050029876:oidc-provider/token.actions.githubusercontent.com" }
# import { to = aws_iam_role.deploy,                    id = "simpictures-deploy" }
# import { to = aws_iam_role.discord_bot_task,          id = "simpictures-discord-bot-prod-role" }
# import { to = aws_iam_role.lambda["image_process"],   id = "simpictures-image-process-prod-role-jk14p1co" }
# import { to = aws_iam_role.lambda["gdpr_export"],     id = "simpictures-gdpr-export-prod-role-7ejexmdb" }
# import { to = aws_iam_role.lambda["db_backup"],       id = "simpictures-db-backup-role-h0qs8d9h" }

# --- 3. compute --------------------------------------------------------------
# import { to = aws_lambda_function.image_process, id = "simpictures-image-process-prod" }
# import { to = aws_lambda_function.gdpr_export,   id = "simpictures-gdpr-export-prod" }
# import { to = aws_lambda_function.db_backup,     id = "simpictures-db-backup" }
# import { to = aws_scheduler_schedule.db_backup,  id = "default/SimpicturesDbBackup" }

# import { to = aws_ecs_cluster.this,        id = "simpictures" }
# import { to = aws_ecs_service.discord_bot, id = "simpictures/discord-bot-prod" }
# import { to = aws_ecs_task_definition.discord_bot, id = "arn:aws:ecs:eu-north-1:975050029876:task-definition/simpictures-discord-bot-prod:37" }

# --- 4. CDN (slowest; ~15 min per apply) -------------------------------------
# import { to = aws_cloudfront_distribution.cdn, id = "E26Q97HTEBOI4M" }

# --- 5. SSM String params ----------------------------------------------------
# import { to = aws_ssm_parameter.string["/simpictures/CLOUDFRONT_CDN_DISTRIBUTION_ID"], id = "/simpictures/CLOUDFRONT_CDN_DISTRIBUTION_ID" }
# import { to = aws_ssm_parameter.string["/simpictures/DB_BACKUP_BUCKET"],               id = "/simpictures/DB_BACKUP_BUCKET" }
# ... remaining String params follow the same shape.
#
# SecureString params are excluded by design — see ssm.tf.
