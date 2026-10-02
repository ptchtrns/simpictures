terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # State lives in the hand-made simpictures-tfstate bucket. Locking uses the
  # S3-native lockfile, so no DynamoDB table is needed.
  backend "s3" {
    bucket       = "simpictures-tfstate"
    key          = "prod/terraform.tfstate"
    region       = "eu-north-1"
    encrypt      = true
    use_lockfile = true
  }
}
