locals {
  account_id = "975050029876"
  region     = "eu-north-1"

  github_repo = "ptchtrns/simpictures"
  domain      = "simpictures.com"
  cdn_domain  = "cdn.simpictures.com"
  site_origin = "https://www.simpictures.com"

  buckets = {
    uploads      = "simpictures-uploads-prod"
    processed    = "simpictures-processed"
    cdn          = "simpictures-cdn"
    gdpr_exports = "simpictures-gdpr-exports"
    db_backups   = "simpictures-db-backups"
    tfstate      = "simpictures-tfstate"
  }

  ecr_repos = {
    image_process = "simpictures/image-process-prod"
    gdpr_export   = "simpictures/gdpr-export-prod"
    maintenance   = "simpictures/maintenance"
    discord_bot   = "simpictures/discord-bot-prod"
  }

  log_groups = {
    image_process = "/aws/lambda/simpictures-image-process-prod"
    gdpr_export   = "/aws/lambda/simpictures-gdpr-export-prod"
    maintenance   = "/aws/lambda/simpictures-maintenance"
    discord_bot   = "/ecs/simpictures-discord-bot-prod"
  }

  log_retention_days = 30
}
