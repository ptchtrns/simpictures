resource "aws_s3_bucket" "this" {
  for_each = local.buckets

  bucket = each.value
}

resource "aws_s3_bucket_public_access_block" "this" {
  for_each = local.buckets

  bucket = aws_s3_bucket.this[each.key].id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "this" {
  for_each = local.buckets

  bucket = aws_s3_bucket.this[each.key].id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "this" {
  for_each = local.buckets

  bucket = aws_s3_bucket.this[each.key].id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

# Versioning on the state bucket is the only safety net against a corrupted
# or accidentally overwritten state file.
resource "aws_s3_bucket_versioning" "tfstate" {
  bucket = aws_s3_bucket.this["tfstate"].id

  versioning_configuration {
    status = "Enabled"
  }
}

# Backups past a month are no use for recovery and would keep deleted
# personal data longer than the Privacy Policy states.
resource "aws_s3_bucket_lifecycle_configuration" "db_backups" {
  bucket = aws_s3_bucket.this["db_backups"].id

  rule {
    id     = "expire-backups"
    status = "Enabled"

    filter {}

    expiration {
      days = 30
    }

    abort_incomplete_multipart_upload {
      days_after_initiation = 1
    }
  }
}

# Export requests stay downloadable for 30 days (EXPORT_REQUEST_TTL_DAYS in
# apps/web), one day of slack on top.
resource "aws_s3_bucket_lifecycle_configuration" "gdpr_exports" {
  bucket = aws_s3_bucket.this["gdpr_exports"].id

  rule {
    id     = "expire-exports"
    status = "Enabled"

    filter {}

    expiration {
      days = 31
    }

    abort_incomplete_multipart_upload {
      days_after_initiation = 1
    }
  }
}

# The browser uploads straight to this bucket with a presigned POST.
resource "aws_s3_bucket_cors_configuration" "uploads" {
  bucket = aws_s3_bucket.this["uploads"].id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["POST"]
    allowed_origins = [local.site_origin]
  }
}

resource "aws_s3_bucket_cors_configuration" "processed" {
  bucket = aws_s3_bucket.this["processed"].id

  cors_rule {
    allowed_methods = ["GET"]
    allowed_origins = [
      "https://simpictures.com",
      local.site_origin,
      "http://localhost:3000",
    ]
    max_age_seconds = 3000
  }
}

# Every finished upload triggers image-process directly, there is no queue in
# between. Only the POST event: PutObject from the Lambda itself must not loop.
resource "aws_s3_bucket_notification" "uploads" {
  bucket = aws_s3_bucket.this["uploads"].id

  lambda_function {
    id                  = "08d2b5da-0af7-4be6-93f2-9d9587e3341d"
    lambda_function_arn = aws_lambda_function.image_process.arn
    events              = ["s3:ObjectCreated:Post"]
  }

  depends_on = [aws_lambda_permission.image_process_s3]
}

data "aws_iam_policy_document" "cdn_bucket" {
  version   = "2008-10-17"
  policy_id = "PolicyForCloudFrontPrivateContent"

  statement {
    sid       = "AllowCloudFrontServicePrincipal"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.this["cdn"].arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "ArnLike"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.cdn.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "cdn" {
  bucket = aws_s3_bucket.this["cdn"].id
  policy = data.aws_iam_policy_document.cdn_bucket.json
}
