data "aws_caller_identity" "current" {}

# Fargate runs on the account's default VPC. Read it, never own it: a
# destroyed default VPC is not recreatable through Terraform.
data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
  filter {
    name   = "default-for-az"
    values = ["true"]
  }
}

data "aws_security_group" "default" {
  vpc_id = data.aws_vpc.default.id
  name   = "default"
}

data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

data "aws_cloudfront_origin_request_policy" "cors_s3" {
  name = "Managed-CORS-S3Origin"
}

data "aws_cloudfront_response_headers_policy" "simple_cors" {
  name = "Managed-SimpleCORS"
}

data "aws_iam_policy" "ecs_task_execution" {
  arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# CI pushes images tagged with the commit SHA. Terraform never deploys code;
# it only needs a valid image reference so a from-scratch create would work.
#
# This fails the whole plan for a missing or empty repo, and the deploy role
# gets push rights only once the function exists. A new Lambda therefore
# starts with `terraform apply -target='aws_ecr_repository.this["<name>"]'`,
# one image pushed by hand with admin credentials (same commands as the deploy
# workflow; with buildx add --provenance=false, Lambda rejects attestation
# indexes), then a full apply.
data "aws_ecr_image" "latest" {
  for_each = local.ecr_repos

  repository_name = each.value
  most_recent     = true
}
