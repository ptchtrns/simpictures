locals {
  log_groups = {
    image_process = "/aws/lambda/simpictures-image-process-prod"
    gdpr_export   = "/aws/lambda/simpictures-gdpr-export-prod"
    db_backup     = "/aws/lambda/simpictures-db-backup"
    discord_bot   = "/ecs/simpictures-discord-bot-prod"
  }
}

# Every group in the account currently has retention=never. Setting retention is
# a real (cheap, useful) change, not a pure import.
resource "aws_cloudwatch_log_group" "this" {
  for_each = local.log_groups

  name              = each.value
  retention_in_days = 30
}

# NOT managed here, deliberately:
#   /aws/lambda/simpictures-image-process   <- stale, no such function exists
#   /aws/lambda/*-staging, /ecs/*-staging   <- staging is out of scope this pass
