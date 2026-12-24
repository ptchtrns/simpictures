# All three functions are arm64 container images. CI (deploy-*.yml) pushes a
# new image and calls update-function-code, so image_uri is ignored here:
# Terraform owns the function's shape, GitHub Actions owns the code.

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

# --- shared policies -----------------------------------------------------------

# Every function reads its config from SSM at runtime instead of env vars.
# Plain parameters are shared, secrets are granted per function below.
data "aws_iam_policy_document" "ssm_parameter_read" {
  statement {
    actions   = ["ssm:GetParameter"]
    resources = [for parameter in aws_ssm_parameter.this : parameter.arn]
  }

  statement {
    actions   = ["kms:Decrypt"]
    resources = ["arn:aws:kms:${local.region}:${local.account_id}:key/*"]

    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values   = ["ssm.${local.region}.amazonaws.com"]
    }
  }
}

resource "aws_iam_policy" "ssm_parameter_read" {
  name   = "allow-ssm-parameter-read"
  policy = data.aws_iam_policy_document.ssm_parameter_read.json

  # A function must never be left without access to its secrets mid-apply
  depends_on = [aws_iam_role_policy.lambda_secrets]
}

# SecureStrings each function decrypts, see ssm.tf.
locals {
  lambda_secrets = {
    image_process = {
      role    = aws_iam_role.image_process.name
      secrets = ["INGEST_KEY"]
    }
    gdpr_export = {
      role    = aws_iam_role.gdpr_export.name
      secrets = ["DATABASE_URL", "INGEST_KEY"]
    }
    maintenance = {
      role    = aws_iam_role.maintenance.name
      secrets = ["DATABASE_URL"]
    }
  }
}

data "aws_iam_policy_document" "lambda_secrets" {
  for_each = local.lambda_secrets

  statement {
    actions = ["ssm:GetParameter"]
    resources = [
      for name in each.value.secrets :
      "arn:aws:ssm:${local.region}:${local.account_id}:parameter/simpictures/${name}"
    ]
  }
}

resource "aws_iam_role_policy" "lambda_secrets" {
  for_each = local.lambda_secrets

  name   = "ssm-secrets-read"
  role   = each.value.role
  policy = data.aws_iam_policy_document.lambda_secrets[each.key].json
}

# Per-function logging policies. The console-generated names are AWS's, kept
# so the import is a no-op.
locals {
  lambda_log_policies = {
    image_process = "AWSLambdaBasicExecutionRole-439bf207-4417-463a-b2b7-30af6db263dd"
    gdpr_export   = "AWSLambdaBasicExecutionRole-ab9f9e38-eabd-45c1-8406-43c960624929"
    maintenance   = "simpictures-maintenance-logs"
  }
}

data "aws_iam_policy_document" "lambda_logs" {
  for_each = local.lambda_log_policies

  statement {
    actions   = ["logs:CreateLogGroup"]
    resources = ["arn:aws:logs:${local.region}:${local.account_id}:*"]
  }

  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.this[each.key].arn}:*"]
  }
}

resource "aws_iam_policy" "lambda_logs" {
  for_each = local.lambda_log_policies

  name   = each.value
  path   = "/service-role/"
  policy = data.aws_iam_policy_document.lambda_logs[each.key].json
}

# --- image-process -------------------------------------------------------------

data "aws_iam_policy_document" "image_process" {
  statement {
    actions   = ["s3:GetObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.this["uploads"].arn}/*"]
  }

  statement {
    actions = ["s3:PutObject"]
    resources = [
      "${aws_s3_bucket.this["processed"].arn}/*",
      "${aws_s3_bucket.this["cdn"].arn}/*",
    ]
  }

  # Watermarking rewrites the published file in place
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.this["cdn"].arn}/*"]
  }

  statement {
    actions   = ["rekognition:DetectModerationLabels"]
    resources = ["*"]
  }

  statement {
    actions   = ["cloudfront:CreateInvalidation"]
    resources = [aws_cloudfront_distribution.cdn.arn]
  }
}

resource "aws_iam_policy" "image_process" {
  name   = "image-process"
  policy = data.aws_iam_policy_document.image_process.json
}

resource "aws_iam_role" "image_process" {
  name               = "simpictures-image-process-prod-role-jk14p1co"
  path               = "/service-role/"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role_policy_attachment" "image_process" {
  for_each = {
    logs  = aws_iam_policy.lambda_logs["image_process"].arn
    ssm   = aws_iam_policy.ssm_parameter_read.arn
    image = aws_iam_policy.image_process.arn
  }

  role       = aws_iam_role.image_process.name
  policy_arn = each.value
}

resource "aws_lambda_function" "image_process" {
  function_name = "simpictures-image-process-prod"
  role          = aws_iam_role.image_process.arn
  package_type  = "Image"
  image_uri     = "${aws_ecr_repository.this["image_process"].repository_url}@${data.aws_ecr_image.latest["image_process"].image_digest}"
  architectures = ["arm64"]
  memory_size   = 512
  timeout       = 25

  environment {
    variables = {
      NODE_ENV = "production"
    }
  }

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.this["image_process"].name
  }

  lifecycle {
    ignore_changes = [image_uri]
  }

  depends_on = [aws_iam_role_policy_attachment.image_process]
}

resource "aws_lambda_permission" "image_process_s3" {
  statement_id   = "lambda-fc196155-6056-4500-9cf3-ee6cab6c95d6"
  action         = "lambda:InvokeFunction"
  function_name  = aws_lambda_function.image_process.function_name
  principal      = "s3.amazonaws.com"
  source_arn     = aws_s3_bucket.this["uploads"].arn
  source_account = local.account_id
}

# --- gdpr-export ---------------------------------------------------------------

data "aws_iam_policy_document" "gdpr_export" {
  statement {
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.this["gdpr_exports"].arn}/*"]
  }

  statement {
    sid       = "ReadSourceBuckets"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.this["processed"].arn}/*"]
  }
}

resource "aws_iam_policy" "gdpr_export" {
  name   = "gdpr-s3"
  policy = data.aws_iam_policy_document.gdpr_export.json
}

resource "aws_iam_role" "gdpr_export" {
  name               = "simpictures-gdpr-export-prod-role-7ejexmdb"
  path               = "/service-role/"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role_policy_attachment" "gdpr_export" {
  for_each = {
    logs = aws_iam_policy.lambda_logs["gdpr_export"].arn
    ssm  = aws_iam_policy.ssm_parameter_read.arn
    s3   = aws_iam_policy.gdpr_export.arn
  }

  role       = aws_iam_role.gdpr_export.name
  policy_arn = each.value
}

resource "aws_lambda_function" "gdpr_export" {
  function_name = "simpictures-gdpr-export-prod"
  role          = aws_iam_role.gdpr_export.arn
  package_type  = "Image"
  image_uri     = "${aws_ecr_repository.this["gdpr_export"].repository_url}@${data.aws_ecr_image.latest["gdpr_export"].image_digest}"
  architectures = ["arm64"]
  memory_size   = 1024
  timeout       = 360

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.this["gdpr_export"].name
  }

  lifecycle {
    ignore_changes = [image_uri]
  }

  depends_on = [aws_iam_role_policy_attachment.gdpr_export]
}

# --- maintenance ---------------------------------------------------------------

# Scheduled jobs (functions/maintenance): DB backups and the hourly clean-up.
# S3 access is limited to writing dumps and deleting picture files of purged
# rejected submissions.
data "aws_iam_policy_document" "maintenance_s3" {
  statement {
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.this["db_backups"].arn}/*"]
  }

  statement {
    actions = ["s3:DeleteObject"]
    resources = [
      "${aws_s3_bucket.this["processed"].arn}/pictures/*",
      "${aws_s3_bucket.this["cdn"].arn}/pictures/*",
    ]
  }
}

resource "aws_iam_role" "maintenance" {
  name               = "simpictures-maintenance-role"
  path               = "/service-role/"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role_policy" "maintenance_s3" {
  name   = "maintenance-s3"
  role   = aws_iam_role.maintenance.name
  policy = data.aws_iam_policy_document.maintenance_s3.json
}

resource "aws_iam_role_policy_attachment" "maintenance" {
  for_each = {
    logs = aws_iam_policy.lambda_logs["maintenance"].arn
    ssm  = aws_iam_policy.ssm_parameter_read.arn
  }

  role       = aws_iam_role.maintenance.name
  policy_arn = each.value
}

resource "aws_lambda_function" "maintenance" {
  function_name = "simpictures-maintenance"
  role          = aws_iam_role.maintenance.arn
  package_type  = "Image"
  image_uri     = "${aws_ecr_repository.this["maintenance"].repository_url}@${data.aws_ecr_image.latest["maintenance"].image_digest}"
  architectures = ["arm64"]
  memory_size   = 256
  # pg_dump of the whole database, the hourly job needs a fraction of this.
  timeout = 300

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.this["maintenance"].name
  }

  lifecycle {
    ignore_changes = [image_uri]
  }

  depends_on = [
    aws_iam_role_policy_attachment.maintenance,
    aws_iam_role_policy.maintenance_s3,
  ]
}
