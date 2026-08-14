data "aws_caller_identity" "current" {}

# The whole stack runs in the default VPC today. Terraform reads it, never owns
# it — importing a default VPC means a stray `terraform destroy` could try to
# delete the account's default networking.
data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

data "aws_security_group" "default" {
  vpc_id = data.aws_vpc.default.id
  name   = "default"
}

# Shared across accounts/services and created by AWS on first ECS use — read,
# don't manage.
data "aws_iam_role" "ecs_task_execution" {
  name = "ecsTaskExecutionRole"
}
