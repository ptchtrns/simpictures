# --- GitHub Actions deploy role -------------------------------------------------

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

# Every workflow that assumes this role runs on main, so no other branch, tag
# or pull request may.
data "aws_iam_policy_document" "deploy_assume" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:${local.github_repo}:ref:refs/heads/main"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name               = "simpictures-deploy"
  description        = ""
  assume_role_policy = data.aws_iam_policy_document.deploy_assume.json
}

# Exactly what the workflows need: push an image, swap the Lambda code, register
# a task definition, roll the service, back up and migrate the database.
data "aws_iam_policy_document" "deploy" {
  statement {
    sid = "Lambda"
    actions = [
      "lambda:UpdateFunctionCode",
      "lambda:GetFunction",
      "lambda:GetFunctionConfiguration",
    ]
    resources = [
      aws_lambda_function.image_process.arn,
      aws_lambda_function.gdpr_export.arn,
      aws_lambda_function.maintenance.arn,
    ]
  }

  statement {
    sid       = "MaintenanceInvoke"
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.maintenance.arn]
  }

  # db-migrate.yml connects to Postgres from the runner
  statement {
    sid       = "MigrationSecretRead"
    actions   = ["ssm:GetParameter"]
    resources = ["arn:aws:ssm:${local.region}:${local.account_id}:parameter/simpictures/DATABASE_URL"]
  }

  statement {
    sid       = "MigrationSecretDecrypt"
    actions   = ["kms:Decrypt"]
    resources = ["arn:aws:kms:${local.region}:${local.account_id}:key/*"]

    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values   = ["ssm.${local.region}.amazonaws.com"]
    }
  }

  statement {
    sid       = "ECR"
    actions   = ["ecr:GetAuthorizationToken"]
    resources = ["*"]
  }

  statement {
    sid = "ECRRepository"
    actions = [
      "ecr:BatchCheckLayerAvailability",
      "ecr:GetDownloadUrlForLayer",
      "ecr:BatchGetImage",
      "ecr:PutImage",
      "ecr:InitiateLayerUpload",
      "ecr:UploadLayerPart",
      "ecr:CompleteLayerUpload",
    ]
    resources = [
      aws_ecr_repository.this["discord_bot"].arn,
      aws_ecr_repository.this["image_process"].arn,
      aws_ecr_repository.this["gdpr_export"].arn,
      aws_ecr_repository.this["maintenance"].arn,
    ]
  }

  statement {
    sid = "ECSTaskDefinition"
    actions = [
      "ecs:DescribeTaskDefinition",
      "ecs:RegisterTaskDefinition",
    ]
    resources = ["*"]
  }

  statement {
    sid = "ECSService"
    actions = [
      "ecs:UpdateService",
      "ecs:DescribeServices",
    ]
    resources = [aws_ecs_service.discord_bot.arn]
  }

  # The two roles in the task definition
  statement {
    sid     = "PassRole"
    actions = ["iam:PassRole"]
    resources = [
      aws_iam_role.ecs_task_execution.arn,
      aws_iam_role.discord_bot.arn,
    ]

    condition {
      test     = "StringLike"
      variable = "iam:PassedToService"
      values   = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role_policy" "deploy" {
  name   = "simpictures-deploy-policy"
  role   = aws_iam_role.deploy.name
  policy = data.aws_iam_policy_document.deploy.json
}

# --- Web app (Vercel) user ------------------------------------------------------

# Vercel has no OIDC trust here, so the Next.js app uses a long-lived access
# key. The key itself is not managed: creating one in Terraform would put the
# secret into state.
resource "aws_iam_user" "prod_app" {
  name = "simpictures-prod-app"

  tags = {
    AKIA6GBMCXM2ATAGIQFA = "simpictures-prod-app-access-key"
  }
}

# Only what the app calls itself, image processing has its own role.
data "aws_iam_policy_document" "prod_app" {
  # Presigned uploads and downloads carry the permissions of this user
  statement {
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.this["uploads"].arn}/*"]
  }

  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.this["gdpr_exports"].arn}/*"]
  }

  statement {
    actions = ["s3:DeleteObject"]
    resources = [
      "${aws_s3_bucket.this["processed"].arn}/*",
      "${aws_s3_bucket.this["cdn"].arn}/*",
    ]
  }

  statement {
    actions = ["lambda:InvokeFunction"]
    resources = [
      aws_lambda_function.image_process.arn,
      aws_lambda_function.gdpr_export.arn,
    ]
  }

  statement {
    actions   = ["sqs:SendMessage"]
    resources = [aws_sqs_queue.discord_bot.arn]
  }
}

resource "aws_iam_policy" "prod_app" {
  name   = "simpictures-prod-app-policy"
  policy = data.aws_iam_policy_document.prod_app.json
}

resource "aws_iam_user_policy_attachment" "prod_app" {
  user       = aws_iam_user.prod_app.name
  policy_arn = aws_iam_policy.prod_app.arn
}
