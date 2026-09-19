provider "aws" {
  region = local.region

  allowed_account_ids = [local.account_id]
}

# CloudFront only accepts ACM certificates and WAF web ACLs from us-east-1.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  allowed_account_ids = [local.account_id]
}
