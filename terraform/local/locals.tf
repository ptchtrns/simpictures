locals {
  account_id = "000000000000"
  region     = "eu-north-1"

  # Bucket names are hardcoded in the app, so they cannot be prefixed. Only
  # the uploads bucket has a -dev variant.
  buckets = {
    uploads      = "simpictures-uploads-dev"
    processed    = "simpictures-processed"
    cdn          = "simpictures-cdn"
    gdpr_exports = "simpictures-gdpr-exports"
    db_backups   = "simpictures-db-backups"
  }

  lambdas = {
    image_process = "simpictures-image-process-dev"
    gdpr_export   = "simpictures-gdpr-export-dev"
    maintenance   = "simpictures-maintenance-dev"
  }
}

locals {
  content_types = {
    jpg  = "image/jpeg"
    webp = "image/webp"
    png  = "image/png"
  }
}
