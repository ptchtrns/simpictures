resource "aws_ecs_cluster" "this" {
  name = "simpictures"
}

resource "aws_ecs_cluster_capacity_providers" "this" {
  cluster_name       = aws_ecs_cluster.this.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]
}

resource "aws_iam_role" "discord_bot_task" {
  name               = "simpictures-discord-bot-prod-role"
  assume_role_policy = data.aws_iam_policy_document.ecs_task_assume.json
}

data "aws_iam_policy_document" "ecs_task_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# TODO: the task role's real policies (SQS receive/delete on the prod queue,
# ssm:GetParameters for the secrets below, kms:Decrypt for the SecureStrings)
# are not reproduced here. Dump and add before applying.

resource "aws_ecs_task_definition" "discord_bot" {
  family                   = "simpictures-discord-bot-prod"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = "256"
  memory                   = "512"

  execution_role_arn = data.aws_iam_role.ecs_task_execution.arn
  task_role_arn      = aws_iam_role.discord_bot_task.arn

  runtime_platform {
    cpu_architecture        = "ARM64"
    operating_system_family = "LINUX"
  }

  container_definitions = jsonencode([
    {
      name      = "simpictures-discord-bot-prod"
      image     = "${local.ecr_base}/simpictures/discord-bot-prod:${var.placeholder_image_tag}"
      essential = true

      environment = [
        { name = "PORT", value = "3000" }, # TODO: confirm against the live task def
        { name = "DISCORD_SERVICE_QUEUE_URL", value = aws_sqs_queue.discord_bot.url },
      ]

      # Values live in SSM and are never rendered by Terraform — only referenced
      # by ARN. See ssm.tf for why the SecureStrings are not managed here.
      secrets = [
        for name, param in local.discord_bot_secret_params : {
          name      = name
          valueFrom = "arn:aws:ssm:${var.region}:${var.account_id}:parameter${param}"
        }
      ]

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = local.log_groups.discord_bot
          "awslogs-region"        = var.region
          "awslogs-stream-prefix" = "ecs"
        }
      }
    }
  ])

  lifecycle {
    # Every deploy renders a new revision (currently at :37).
    ignore_changes = [container_definitions]
  }
}

resource "aws_ecs_service" "discord_bot" {
  name    = "discord-bot-prod"
  cluster = aws_ecs_cluster.this.id

  task_definition = aws_ecs_task_definition.discord_bot.arn
  desired_count   = 1

  capacity_provider_strategy {
    capacity_provider = "FARGATE"
    weight            = 1
    base              = 0
  }

  network_configuration {
    subnets          = data.aws_subnets.default.ids
    security_groups  = [data.aws_security_group.default.id]
    assign_public_ip = true
  }

  lifecycle {
    # deploy-discord-bot.yml renders a task def and calls the ECS deploy action.
    # Without this, every terraform apply would roll the service back.
    ignore_changes = [task_definition, desired_count]
  }
}
