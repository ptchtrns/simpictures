# Everything goes to MiniStack. Credentials are fake; the 12-digit account id
# only has to match MINISTACK_ACCOUNT_ID in docker-compose.yml so ARNs line up.
provider "aws" {
  region     = local.region
  access_key = "test"
  secret_key = "test"

  s3_use_path_style           = true
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true

  endpoints {
    cloudfront = var.ministack_endpoint
    iam        = var.ministack_endpoint
    lambda     = var.ministack_endpoint
    logs       = var.ministack_endpoint
    s3         = var.ministack_endpoint
    sqs        = var.ministack_endpoint
    ssm        = var.ministack_endpoint
    sts        = var.ministack_endpoint
  }
}
