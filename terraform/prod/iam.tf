# --- GitHub Actions deploy role -------------------------------------------------

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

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
      test     = "StringLike"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:${local.github_repo}:*"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name               = "simpictures-deploy"
  description        = ""
  assume_role_policy = data.aws_iam_policy_document.deploy_assume.json
}

# Exactly what the deploy-*.yml workflows need: push an image, swap the Lambda
# code, register a task definition and roll the service. The staging ARNs are
# listed because the policy already grants them; they are not managed here.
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
      "arn:aws:lambda:${local.region}:${local.account_id}:function:simpictures-image-process-staging",
      "arn:aws:lambda:${local.region}:${local.account_id}:function:simpictures-gdpr-export-staging",
      aws_lambda_function.gdpr_export.arn,
      aws_lambda_function.maintenance.arn,
    ]
  }

  statement {
    sid       = "MaintenanceInvoke"
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.maintenance.arn]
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
      "arn:aws:ecr:${local.region}:${local.account_id}:repository/simpictures/discord-bot-staging",
      aws_ecr_repository.this["discord_bot"].arn,
      "arn:aws:ecr:${local.region}:${local.account_id}:repository/simpictures/image-process-staging",
      aws_ecr_repository.this["image_process"].arn,
      "arn:aws:ecr:${local.region}:${local.account_id}:repository/simpictures/gdpr-export-staging",
      aws_ecr_repository.this["gdpr_export"].arn,
      aws_ecr_repository.this["maintenance"].arn,
    ]
  }

  statement {
    sid = "ECS"
    actions = [
      "ecs:DescribeTaskDefinition",
      "ecs:RegisterTaskDefinition",
      "ecs:UpdateService",
      "ecs:DescribeServices",
    ]
    resources = ["*"]
  }

  statement {
    sid       = "PassRole"
    actions   = ["iam:PassRole"]
    resources = ["*"]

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

data "aws_iam_policy_document" "prod_app" {
  statement {
    actions = ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"]
    resources = [
      "arn:aws:s3:::simpictures-*",
      "arn:aws:s3:::simpictures-*/*",
    ]
  }

  statement {
    actions   = ["rekognition:DetectModerationLabels"]
    resources = ["*"]
  }

  statement {
    actions = ["lambda:InvokeFunction"]
    resources = [
      aws_lambda_function.image_process.arn,
      aws_lambda_function.gdpr_export.arn,
    ]
  }

  # E2NLHXE0AT83D2 was deleted with the old media distribution; kept so the
  # import is a no-op.
  statement {
    actions = ["cloudfront:CreateInvalidation"]
    resources = [
      aws_cloudfront_distribution.cdn.arn,
      "arn:aws:cloudfront::${local.account_id}:distribution/E2NLHXE0AT83D2",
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
