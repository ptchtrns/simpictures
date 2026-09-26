# discord-bot runs as a single Fargate task on the default VPC with a public
# IP (no NAT, no load balancer). The cluster and service were created by the
# ECS console, which still manages them through two CloudFormation stacks
# (Infra-ECS-Cluster-simpictures-469b92bd,
# ECS-Console-V2-Service-discord-bot-prod-simpictures-dcaecd6f). Deleting
# either stack deletes the cluster or service. To retire a stack, first set
# DeletionPolicy: Retain on its resource.

resource "aws_ecs_cluster" "this" {
  name = "simpictures"

  setting {
    name  = "containerInsights"
    value = "disabled"
  }

  configuration {
    execute_command_configuration {
      logging = "DEFAULT"
    }
  }
}

resource "aws_ecs_cluster_capacity_providers" "this" {
  cluster_name       = aws_ecs_cluster.this.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]
}

# --- roles ---------------------------------------------------------------------

data "aws_iam_policy_document" "ecs_tasks_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# Execution role: image pull, log delivery and SSM secret injection. AWS's
# default name, but this account only has simpictures in it.
resource "aws_iam_role" "ecs_task_execution" {
  name               = "ecsTaskExecutionRole"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume.json
}

resource "aws_iam_role_policy_attachment" "ecs_task_execution" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = data.aws_iam_policy.ecs_task_execution.arn
}

data "aws_iam_policy_document" "ecs_ssm_read" {
  statement {
    actions   = ["ssm:GetParameters"]
    resources = ["arn:aws:ssm:${local.region}:${local.account_id}:parameter/simpictures/*"]
  }
}

resource "aws_iam_role_policy" "ecs_ssm_read" {
  name   = "simpictures-ecs-ssm-read"
  role   = aws_iam_role.ecs_task_execution.name
  policy = data.aws_iam_policy_document.ecs_ssm_read.json
}

# Task role: what the bot itself may call.
data "aws_iam_policy_document" "discord_bot_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [local.account_id]
    }

    condition {
      test     = "ArnLike"
      variable = "aws:SourceArn"
      values   = ["arn:aws:ecs:${local.region}:${local.account_id}:*"]
    }
  }
}

resource "aws_iam_role" "discord_bot" {
  name               = "simpictures-discord-bot-prod-role"
  description        = ""
  assume_role_policy = data.aws_iam_policy_document.discord_bot_assume.json
}

data "aws_iam_policy_document" "discord_bot" {
  statement {
    actions = [
      "sqs:ReceiveMessage",
      "sqs:DeleteMessage",
      "sqs:GetQueueAttributes",
    ]
    resources = [aws_sqs_queue.discord_bot.arn]
  }
}

resource "aws_iam_policy" "discord_bot" {
  name   = "simpictures-discord-bot-prod-rolePolicy"
  policy = data.aws_iam_policy_document.discord_bot.json
}

resource "aws_iam_role_policy_attachment" "discord_bot" {
  role       = aws_iam_role.discord_bot.name
  policy_arn = aws_iam_policy.discord_bot.arn
}

# --- task definition + service -------------------------------------------------

# CI registers a new revision per deploy from the latest one, so the image
# here is read back from AWS rather than pinned. Terraform registers a
# revision only when the shape below changes, and CI picks that up next run.
data "aws_ecs_task_definition" "discord_bot" {
  task_definition = "simpictures-discord-bot-prod"
}

data "aws_ecs_container_definition" "discord_bot" {
  task_definition = data.aws_ecs_task_definition.discord_bot.arn
  container_name  = "simpictures-discord-bot-prod"
}

locals {
  discord_bot_ssm_secrets = {
    DISCORD_EMOJI_SIMPICTURES     = "DISCORD_EMOJI_SIMPICTURES_PRODUCTION"
    DISCORD_FEED_CHANNEL_ID       = "DISCORD_FEED_CHANNEL_ID_PRODUCTION"
    DISCORD_GUILD_ID              = "DISCORD_GUILD_ID_PRODUCTION"
    DISCORD_HIGHLIGHTS_CHANNEL_ID = "DISCORD_HIGHLIGHTS_CHANNEL_ID_PRODUCTION"
    DISCORD_MEMBER_ROLE_ID        = "DISCORD_MEMBER_ROLE_ID_PRODUCTION"
    DISCORD_QUEUE_CHANNEL_ID      = "DISCORD_QUEUE_CHANNEL_ID_PRODUCTION"
    DISCORD_TOKEN                 = "DISCORD_TOKEN_PRODUCTION"
    DISCORD_VERIFY_CHANNEL_ID     = "DISCORD_VERIFY_CHANNEL_ID_PRODUCTION"
    WEBSITE_API_KEY               = "DISCORD_BOT_API_KEY"
    WEBSITE_BASE_URL              = "WEBSITE_BASE_URL_PROD"
    DISCORD_SUPPORTER_ROLE_ID     = "DISCORD_SUPPORTER_ROLE_ID_PRODUCTION"
  }
}

resource "aws_ecs_task_definition" "discord_bot" {
  family                   = "simpictures-discord-bot-prod"
  cpu                      = "256"
  memory                   = "512"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  task_role_arn            = aws_iam_role.discord_bot.arn
  execution_role_arn       = aws_iam_role.ecs_task_execution.arn
  track_latest             = true

  runtime_platform {
    cpu_architecture        = "ARM64"
    operating_system_family = "LINUX"
  }

  container_definitions = jsonencode([
    {
      name      = "simpictures-discord-bot-prod"
      image     = data.aws_ecs_container_definition.discord_bot.image
      cpu       = 256
      memory    = 512
      essential = true

      portMappings = [
        {
          name          = "main-3001-tcp"
          containerPort = 3001
          hostPort      = 3001
          protocol      = "tcp"
          appProtocol   = "http"
        },
      ]

      environment = [
        { name = "PORT", value = "3001" },
        { name = "DISCORD_SERVICE_QUEUE_URL", value = aws_sqs_queue.discord_bot.url },
      ]

      secrets = [
        for env_name, param in local.discord_bot_ssm_secrets : {
          name      = env_name
          valueFrom = "arn:aws:ssm:${local.region}:${local.account_id}:parameter/simpictures/${param}"
        }
      ]

      stopTimeout = 10

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = aws_cloudwatch_log_group.this["discord_bot"].name
          awslogs-create-group  = "true"
          awslogs-region        = local.region
          awslogs-stream-prefix = "ecs"
        }
      }

      mountPoints    = []
      volumesFrom    = []
      systemControls = []
    },
  ])
}

resource "aws_ecs_service" "discord_bot" {
  name             = "discord-bot-prod"
  cluster          = aws_ecs_cluster.this.id
  task_definition  = aws_ecs_task_definition.discord_bot.arn
  desired_count    = 1
  platform_version = "LATEST"

  capacity_provider_strategy {
    capacity_provider = "FARGATE"
    weight            = 1
    base              = 0
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  deployment_maximum_percent         = 200
  deployment_minimum_healthy_percent = 100
  availability_zone_rebalancing      = "ENABLED"
  enable_ecs_managed_tags            = true
  propagate_tags                     = "NONE"

  network_configuration {
    subnets          = data.aws_subnets.default.ids
    security_groups  = [data.aws_security_group.default.id]
    assign_public_ip = true
  }

  # CI deploys by pointing the service at the revision it just registered.
  lifecycle {
    ignore_changes = [task_definition]
  }

  depends_on = [aws_ecs_cluster_capacity_providers.this]
}
