locals {
  ecr_repos = [
    "simpictures/image-process-prod",
    "simpictures/gdpr-export-prod",
    "simpictures/discord-bot-prod",
    "simpictures/db-backup", # not env-suffixed in AWS; shared, lives in the prod root
  ]
}

resource "aws_ecr_repository" "this" {
  for_each = toset(local.ecr_repos)

  name                 = each.value
  image_tag_mutability = "MUTABLE"

  encryption_configuration {
    encryption_type = "AES256"
  }

  image_scanning_configuration {
    scan_on_push = false # TODO: current state is off; turning it on is a real change
  }
}

# NEW — no lifecycle policies exist in AWS today, so every SHA-tagged image ever
# pushed is still stored. This is an intentional addition, not an import.
resource "aws_ecr_lifecycle_policy" "expire_untagged" {
  for_each = aws_ecr_repository.this

  repository = each.value.name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Expire untagged images after 14 days"
        selection = {
          tagStatus   = "untagged"
          countType   = "sinceImagePushed"
          countUnit   = "days"
          countNumber = 14
        }
        action = { type = "expire" }
      },
      {
        rulePriority = 2
        description  = "Keep the 30 most recent images"
        selection = {
          tagStatus   = "any"
          countType   = "imageCountMoreThan"
          countNumber = 30
        }
        action = { type = "expire" }
      },
    ]
  })
}
