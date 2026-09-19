# Web app -> discord-bot. The bot long-polls (20 s) and deletes on success.
resource "aws_sqs_queue" "discord_bot" {
  name = "simpictures-discord-bot-prod"

  max_message_size          = 1048576
  receive_wait_time_seconds = 20
  sqs_managed_sse_enabled   = true

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.discord_bot_dlq.arn
    maxReceiveCount     = 10
  })
}

resource "aws_sqs_queue" "discord_bot_dlq" {
  name = "simpictures-discord-bot-prod-dlq"

  max_message_size        = 1048576
  sqs_managed_sse_enabled = true
}

resource "aws_sqs_queue_redrive_allow_policy" "discord_bot_dlq" {
  queue_url = aws_sqs_queue.discord_bot_dlq.id

  redrive_allow_policy = jsonencode({
    redrivePermission = "byQueue"
    sourceQueueArns   = [aws_sqs_queue.discord_bot.arn]
  })
}

# Console-generated access policy. Effective access comes from IAM
# (simpictures-prod-app-policy sends, the ECS task role receives); the
# simpictures-prod-discord-bot user named here has no credentials.
data "aws_iam_policy_document" "discord_bot_queue" {
  policy_id = "__default_policy_ID"

  statement {
    sid       = "__owner_statement"
    actions   = ["SQS:*"]
    resources = [aws_sqs_queue.discord_bot.arn]

    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::${local.account_id}:root"]
    }
  }

  statement {
    sid       = "__sender_statement"
    actions   = ["SQS:SendMessage"]
    resources = [aws_sqs_queue.discord_bot.arn]

    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::${local.account_id}:user/simpictures-prod-discord-bot"]
    }
  }

  statement {
    sid = "__receiver_statement"
    actions = [
      "SQS:ChangeMessageVisibility",
      "SQS:DeleteMessage",
      "SQS:ReceiveMessage",
    ]
    resources = [aws_sqs_queue.discord_bot.arn]

    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::${local.account_id}:user/simpictures-prod-discord-bot"]
    }
  }
}

resource "aws_sqs_queue_policy" "discord_bot" {
  queue_url = aws_sqs_queue.discord_bot.id
  policy    = data.aws_iam_policy_document.discord_bot_queue.json
}

data "aws_iam_policy_document" "discord_bot_dlq_queue" {
  policy_id = "__default_policy_ID"

  statement {
    sid       = "__owner_statement"
    actions   = ["SQS:*"]
    resources = [aws_sqs_queue.discord_bot_dlq.arn]

    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::${local.account_id}:root"]
    }
  }
}

resource "aws_sqs_queue_policy" "discord_bot_dlq" {
  queue_url = aws_sqs_queue.discord_bot_dlq.id
  policy    = data.aws_iam_policy_document.discord_bot_dlq_queue.json
}
