# --- S3 ------------------------------------------------------------------------

resource "aws_s3_bucket" "this" {
  for_each = local.buckets

  bucket = each.value
}

resource "aws_s3_bucket_cors_configuration" "uploads" {
  bucket = aws_s3_bucket.this["uploads"].id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["POST"]
    allowed_origins = [var.web_origin]
  }
}

resource "aws_s3_bucket_cors_configuration" "processed" {
  bucket = aws_s3_bucket.this["processed"].id

  cors_rule {
    allowed_methods = ["GET"]
    allowed_origins = [var.web_origin]
    max_age_seconds = 3000
  }
}

# Same wiring as prod: a finished presigned POST invokes image-process.
resource "aws_s3_bucket_notification" "uploads" {
  bucket = aws_s3_bucket.this["uploads"].id

  lambda_function {
    lambda_function_arn = aws_lambda_function.this["image_process"].arn
    events              = ["s3:ObjectCreated:Post"]
  }

  depends_on = [aws_lambda_permission.s3]
}

# --- SQS -----------------------------------------------------------------------

resource "aws_sqs_queue" "discord_bot" {
  name                      = "simpictures-discord-bot-dev"
  receive_wait_time_seconds = 20

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.discord_bot_dlq.arn
    maxReceiveCount     = 10
  })
}

resource "aws_sqs_queue" "discord_bot_dlq" {
  name = "simpictures-discord-bot-dev-dlq"
}

# --- SSM -----------------------------------------------------------------------

# The Lambdas resolve every base URL unconditionally, so all three must exist
# even though only the dev one is used.
resource "aws_ssm_parameter" "string" {
  for_each = {
    CLOUDFRONT_CDN_DISTRIBUTION_ID = aws_cloudfront_distribution.cdn.id
    DB_BACKUP_BUCKET               = aws_s3_bucket.this["db_backups"].bucket
    WEBSITE_BASE_URL_PROD          = var.web_origin
    WEBSITE_BASE_URL_STAGING       = var.web_origin
  }

  name  = "/simpictures/${each.key}"
  type  = "String"
  value = each.value
}

resource "aws_ssm_parameter" "secure" {
  for_each = var.ssm_secure

  name  = "/simpictures/${each.key}"
  type  = "SecureString"
  value = each.value
}

# --- Lambda --------------------------------------------------------------------

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda" {
  name               = "simpictures-lambda-dev"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

# Registered in proxy mode (MINISTACK_LAMBDA_PROXY_URL): MiniStack forwards
# every invocation as an HTTP POST to the function's scripts/serve.ts on the
# host, which runs the handler from source under tsx watch. Chosen over the
# real images because those are arm64 (qemu on x86_64), need a build per
# change and a Docker socket mounted into MiniStack.
#
# MiniStack needs a deployment package even in proxy mode. It never runs.
data "archive_file" "stub" {
  type        = "zip"
  output_path = "${path.module}/.terraform/stub.zip"

  source {
    filename = "index.js"
    content  = "exports.handler = async () => { throw new Error('proxied to the host dev server'); };"
  }
}

resource "aws_lambda_function" "this" {
  for_each = local.lambdas

  function_name    = each.value
  role             = aws_iam_role.lambda.arn
  runtime          = "nodejs22.x"
  handler          = "index.handler"
  filename         = data.archive_file.stub.output_path
  source_code_hash = data.archive_file.stub.output_base64sha256
  timeout          = 360

  environment {
    variables = {
      MINISTACK_LAMBDA_PROXY_URL = var.lambda_proxy_urls[each.key]
    }
  }
}

resource "aws_lambda_permission" "s3" {
  statement_id  = "AllowS3Invoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.this["image_process"].function_name
  principal     = "s3.amazonaws.com"
  source_arn    = aws_s3_bucket.this["uploads"].arn
}

# --- CloudFront ----------------------------------------------------------------

# Exists so image-process's CreateInvalidation call has a target. Nothing is
# served through it; the app builds CDN URLs itself.
resource "aws_cloudfront_distribution" "cdn" {
  enabled = true
  comment = "local stand-in for cdn.simpictures.com"

  origin {
    origin_id   = "cdn"
    domain_name = aws_s3_bucket.this["cdn"].bucket_regional_domain_name
  }

  default_cache_behavior {
    target_origin_id       = "cdn"
    viewer_protocol_policy = "allow-all"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

# --- Seed objects --------------------------------------------------------------

# Static files the app expects on the CDN regardless of what was uploaded
# locally (the default avatar, for now). Add files under assets/ mirroring
# their CDN path and they are uploaded on the next apply.
resource "aws_s3_object" "cdn_seed" {
  for_each = fileset("${path.module}/assets", "**")

  bucket       = aws_s3_bucket.this["cdn"].id
  key          = each.value
  source       = "${path.module}/assets/${each.value}"
  etag         = filemd5("${path.module}/assets/${each.value}")
  content_type = lookup(local.content_types, regex("[^.]+$", each.value), "application/octet-stream")
}
