locals {
  # Bucket names are hardcoded in application source (see
  # apps/web/src/services/presignedUrl.service.ts and profile.service.ts), so
  # these names are load-bearing — renaming means a code change.
  buckets = {
    uploads      = "simpictures-uploads-prod"
    processed    = "simpictures-processed"
    cdn          = "simpictures-cdn"
    gdpr_exports = "simpictures-gdpr-exports"
    db_backups   = "simpictures-db-backups"
  }
}

resource "aws_s3_bucket" "this" {
  for_each = local.buckets

  bucket = each.value

  lifecycle {
    prevent_destroy = true
  }
}

# TODO: fill these from the real buckets during the plan loop. Left minimal on
# purpose — writing a guessed public access block or bucket policy is the one
# way this draft could actually break something on a first apply.
#
# Needed per bucket before applying anything:
#   - aws_s3_bucket_public_access_block
#   - aws_s3_bucket_policy         (cdn/processed are read by CloudFront)
#   - aws_s3_bucket_cors_configuration  (uploads: browser presigned POST)
#   - aws_s3_bucket_server_side_encryption_configuration

# NEW — no lifecycle rules exist today. Backups and GDPR exports accumulate
# forever.
resource "aws_s3_bucket_lifecycle_configuration" "db_backups" {
  bucket = aws_s3_bucket.this["db_backups"].id

  rule {
    id     = "expire-old-backups"
    status = "Enabled"

    filter {}

    expiration {
      days = 90 # TODO: confirm against whatever retention the ToS/Privacy docs promise
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "gdpr_exports" {
  bucket = aws_s3_bucket.this["gdpr_exports"].id

  rule {
    id     = "expire-exports"
    status = "Enabled"

    filter {}

    expiration {
      days = 7 # export links are short-lived; confirm against the GDPR flow
    }
  }
}

# image-process is triggered by uploads landing in the bucket — not by an event
# source mapping. This notification is the only wiring between them.
resource "aws_s3_bucket_notification" "uploads" {
  bucket = aws_s3_bucket.this["uploads"].id

  lambda_function {
    lambda_function_arn = aws_lambda_function.image_process.arn
    events              = ["s3:ObjectCreated:Post"]
  }

  depends_on = [aws_lambda_permission.image_process_s3]
}
