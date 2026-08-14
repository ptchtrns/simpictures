# SecureString parameters are deliberately NOT managed by Terraform.
#
# Importing an SSM SecureString writes its decrypted value into the state file.
# That would put DATABASE_URL, DISCORD_TOKEN_PRODUCTION, INGEST_KEY and
# DISCORD_BOT_API_KEY in plaintext into whatever bucket holds state, and into
# every plan artifact CI produces. Not worth it — these are created once and
# rotated by hand.
#
# Left unmanaged on purpose:
#   /simpictures/DATABASE_URL
#   /simpictures/DISCORD_TOKEN_PRODUCTION
#   /simpictures/INGEST_KEY
#   /simpictures/DISCORD_BOT_API_KEY

locals {
  # Plain String parameters, safe to manage. Values still get ignored so a
  # console edit isn't reverted by the next apply.
  ssm_string_params = {
    "/simpictures/CLOUDFRONT_CDN_DISTRIBUTION_ID"       = aws_cloudfront_distribution.cdn.id
    "/simpictures/DB_BACKUP_BUCKET"                     = local.buckets.db_backups
    "/simpictures/WEBSITE_BASE_URL_PROD"                = "https://simpictures.com" # TODO: confirm
    "/simpictures/DISCORD_GUILD_ID_PRODUCTION"          = "TODO"
    "/simpictures/DISCORD_EMOJI_SIMPICTURES_PRODUCTION" = "TODO"
    "/simpictures/DISCORD_FEED_CHANNEL_ID_PRODUCTION"   = "TODO"
    "/simpictures/DISCORD_HIGHLIGHTS_CHANNEL_ID_PRODUCTION" = "TODO"
    "/simpictures/DISCORD_MEMBER_ROLE_ID_PRODUCTION"    = "TODO"
    "/simpictures/DISCORD_QUEUE_CHANNEL_ID_PRODUCTION"  = "TODO"
    "/simpictures/DISCORD_VERIFY_CHANNEL_ID_PRODUCTION" = "TODO"
  }

  # Referenced by the ECS task definition. Names only — no values pass through
  # Terraform.
  discord_bot_secret_params = {
    DISCORD_TOKEN                = "/simpictures/DISCORD_TOKEN_PRODUCTION"
    DISCORD_GUILD_ID             = "/simpictures/DISCORD_GUILD_ID_PRODUCTION"
    DISCORD_EMOJI_SIMPICTURES    = "/simpictures/DISCORD_EMOJI_SIMPICTURES_PRODUCTION"
    DISCORD_FEED_CHANNEL_ID      = "/simpictures/DISCORD_FEED_CHANNEL_ID_PRODUCTION"
    DISCORD_HIGHLIGHTS_CHANNEL_ID = "/simpictures/DISCORD_HIGHLIGHTS_CHANNEL_ID_PRODUCTION"
    DISCORD_MEMBER_ROLE_ID       = "/simpictures/DISCORD_MEMBER_ROLE_ID_PRODUCTION"
    DISCORD_QUEUE_CHANNEL_ID     = "/simpictures/DISCORD_QUEUE_CHANNEL_ID_PRODUCTION"
    DISCORD_VERIFY_CHANNEL_ID    = "/simpictures/DISCORD_VERIFY_CHANNEL_ID_PRODUCTION"
    WEBSITE_BASE_URL             = "/simpictures/WEBSITE_BASE_URL_PROD"
    WEBSITE_API_KEY              = "/simpictures/DISCORD_BOT_API_KEY"
  }
}

resource "aws_ssm_parameter" "string" {
  for_each = local.ssm_string_params

  name  = each.key
  type  = "String"
  value = each.value

  lifecycle {
    ignore_changes = [value]
  }
}
