# Plain String parameters only. SecureStrings (DATABASE_URL, INGEST_KEY,
# DISCORD_TOKEN_PRODUCTION, DISCORD_BOT_API_KEY) stay out of Terraform on
# purpose: managing them would copy the plaintext into state.
#
# The ECS task definition (secrets) and the Lambdas (SSM at runtime) read
# these by name, so the names are the contract:
#   image-process  INGEST_KEY, CLOUDFRONT_CDN_DISTRIBUTION_ID, WEBSITE_BASE_URL_*
#   gdpr-export    INGEST_KEY, DATABASE_URL, WEBSITE_BASE_URL_*
#   maintenance    DATABASE_URL, DB_BACKUP_BUCKET
#   discord-bot    see local.discord_bot_ssm_secrets in ecs.tf
# A Lambda can only decrypt the secrets listed in local.lambda_secrets.
#
# Copies elsewhere that must match: INGEST_KEY and DISCORD_BOT_API_KEY in
# Vercel, DATABASE_URL in Vercel and the GitHub secret used by db-migrate.yml.

locals {
  ssm_parameters = {
    CLOUDFRONT_CDN_DISTRIBUTION_ID           = aws_cloudfront_distribution.cdn.id
    DB_BACKUP_BUCKET                         = aws_s3_bucket.this["db_backups"].bucket
    WEBSITE_BASE_URL_PROD                    = local.site_origin
    DISCORD_EMOJI_SIMPICTURES_PRODUCTION     = "<:simpictures:1535011616863551589>"
    DISCORD_FEED_CHANNEL_ID_PRODUCTION       = "1375226819598356500"
    DISCORD_GUILD_ID_PRODUCTION              = "1108493078295224361"
    DISCORD_HIGHLIGHTS_CHANNEL_ID_PRODUCTION = "1535012199389597706"
    DISCORD_MEMBER_ROLE_ID_PRODUCTION        = "1534214263340531843"
    DISCORD_QUEUE_CHANNEL_ID_PRODUCTION      = "1375222831755034684"
    DISCORD_SUPPORTER_ROLE_ID_PRODUCTION     = "1544345886480539689"
    DISCORD_VERIFY_CHANNEL_ID_PRODUCTION     = "1535012843001479344"

    # Staging is gone, but image-process and gdpr-export still resolve this at
    # startup. Remove it only after their code stops reading it.
    WEBSITE_BASE_URL_STAGING = "https://testapp.simpictures.com"
  }
}

resource "aws_ssm_parameter" "this" {
  for_each = local.ssm_parameters

  name  = "/simpictures/${each.key}"
  type  = "String"
  value = each.value
}
