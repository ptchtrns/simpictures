resource "aws_sqs_queue" "discord_bot_dlq" {
  name = "simpictures-discord-bot-prod-dlq"

  # TODO: read real values off the live queue before applying
  message_retention_seconds = 1209600 # 14 days
}

resource "aws_sqs_queue" "discord_bot" {
  name = "simpictures-discord-bot-prod"

  # TODO: confirm against the live queue — visibility timeout in particular,
  # since apps/discord-bot polls with ReceiveMessage and deletes explicitly.
  visibility_timeout_seconds = 30
  message_retention_seconds  = 345600 # 4 days

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.discord_bot_dlq.arn
    maxReceiveCount     = 5
  })
}
