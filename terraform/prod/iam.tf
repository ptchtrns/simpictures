# GitHub Actions OIDC. The provider already exists in the account — importing it
# is safer than creating a second one.
resource "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"

  client_id_list = ["sts.amazonaws.com"]

  # Modern AWS ignores the thumbprint for this provider, but the argument is
  # still required. TODO: copy the live value rather than inventing one.
  thumbprint_list = ["TODO"]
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

    # The live trust policy lists this same pattern twice — a duplicate, not two
    # different repos. Collapsed to one here; that difference will show up as a
    # diff on the first plan and is safe to accept.
    condition {
      test     = "StringLike"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:${var.github_repo}:*"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name               = "simpictures-deploy"
  assume_role_policy = data.aws_iam_policy_document.deploy_assume.json
}

# TODO: the live role carries one inline policy, `simpictures-deploy-policy`,
# whose body this draft does not have. Dump it and paste it in before applying —
# an apply without it would strip CI's ability to deploy:
#   aws iam get-role-policy --role-name simpictures-deploy \
#     --policy-name simpictures-deploy-policy
#
# resource "aws_iam_role_policy" "deploy" {
#   name   = "simpictures-deploy-policy"
#   role   = aws_iam_role.deploy.id
#   policy = jsonencode({ ... })
# }

# NOT managed: `simpictures-prod-deploy-role` (last used 2026-02-21, believed
# stale) and `simpictures-image-process-role-y90dhmdx` (function no longer
# exists). Both are deletion candidates, not import candidates.
