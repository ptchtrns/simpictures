locals {
  ecr_base = "${var.account_id}.dkr.ecr.${var.region}.amazonaws.com"
}

# --- roles -------------------------------------------------------------------
# The live roles were created by the Lambda console, hence the generated
# suffixes. Names must match exactly for an import to land. Rename only after
# state is green — a rename is a destroy+create.

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

locals {
  lambda_roles = {
    image_process = "simpictures-image-process-prod-role-jk14p1co"
    gdpr_export   = "simpictures-gdpr-export-prod-role-7ejexmdb"
    db_backup     = "simpictures-db-backup-role-h0qs8d9h"
  }
}

resource "aws_iam_role" "lambda" {
  for_each = local.lambda_roles

  name               = each.value
  path               = "/service-role/"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

# TODO: each of these roles has inline and/or attached policies that this draft
# does not reproduce. Dump them before applying:
#   aws iam list-role-policies --role-name <name>
#   aws iam list-attached-role-policies --role-name <name>
# Applying without them would strip the functions' permissions.

# --- functions ---------------------------------------------------------------

resource "aws_lambda_function" "image_process" {
  function_name = "simpictures-image-process-prod"
  role          = aws_iam_role.lambda["image_process"].arn

  package_type  = "Image"
  image_uri     = "${local.ecr_base}/simpictures/image-process-prod:${var.placeholder_image_tag}"
  architectures = ["arm64"]

  memory_size = 512
  timeout     = 25

  environment {
    variables = {
      NODE_ENV = "production"
    }
  }

  lifecycle {
    # GitHub Actions (deploy-image-process.yml) owns the image tag.
    ignore_changes = [image_uri]
  }
}

resource "aws_lambda_function" "gdpr_export" {
  function_name = "simpictures-gdpr-export-prod"
  role          = aws_iam_role.lambda["gdpr_export"].arn

  package_type  = "Image"
  image_uri     = "${local.ecr_base}/simpictures/gdpr-export-prod:${var.placeholder_image_tag}"
  architectures = ["arm64"]

  memory_size = 1024
  timeout     = 360

  # No env vars in AWS today — config is read from SSM at runtime
  # (functions/gdpr-export/src/config.ts).

  lifecycle {
    ignore_changes = [image_uri]
  }
}

resource "aws_lambda_function" "db_backup" {
  function_name = "simpictures-db-backup"
  role          = aws_iam_role.lambda["db_backup"].arn

  package_type  = "Image"
  image_uri     = "${local.ecr_base}/simpictures/db-backup:${var.placeholder_image_tag}"
  architectures = ["arm64"]

  memory_size = 256
  timeout     = 60

  lifecycle {
    ignore_changes = [image_uri]
  }
}

# --- invoke permissions ------------------------------------------------------
# Only image-process has a resource policy today (S3 invokes it). gdpr-export
# and the watermark path are invoked with SDK credentials from the web app, so
# they need no resource policy — the caller's IAM policy governs that.

resource "aws_lambda_permission" "image_process_s3" {
  statement_id  = "AllowExecutionFromS3Bucket" # TODO: match the live statement id
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.image_process.function_name
  principal     = "s3.amazonaws.com"
  source_arn    = "arn:aws:s3:::${local.buckets.uploads}"
  source_account = var.account_id
}
