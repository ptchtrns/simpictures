# DRAFT — nothing here has been applied or imported. See README.md.

terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0" # TODO: pin to whatever is current when you first init
    }
  }

  # Backend intentionally left commented out for the draft.
  # Nothing has been created for this and no existing bucket is touched.
  #
  # backend "s3" {
  #   bucket       = "simpictures-tfstate"   # does not exist yet
  #   key          = "prod/terraform.tfstate"
  #   region       = "eu-north-1"
  #   encrypt      = true
  #   use_lockfile = true                    # native S3 locking, no DynamoDB table
  # }
}
