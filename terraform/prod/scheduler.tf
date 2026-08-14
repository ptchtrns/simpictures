# db-backup runs on EventBridge Scheduler (`SimpicturesDbBackup`), not an
# EventBridge rule. Worth keeping in mind for the scheduled-email work: one
# recurring schedule draining a queue/table beats one schedule per item.

resource "aws_iam_role" "scheduler_db_backup" {
  name               = "simpictures-scheduler-db-backup" # TODO: match the live role name
  assume_role_policy = data.aws_iam_policy_document.scheduler_assume.json
}

data "aws_iam_policy_document" "scheduler_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["scheduler.amazonaws.com"]
    }
  }
}

resource "aws_iam_role_policy" "scheduler_db_backup" {
  name = "invoke-db-backup"
  role = aws_iam_role.scheduler_db_backup.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "lambda:InvokeFunction"
      Resource = aws_lambda_function.db_backup.arn
    }]
  })
}

resource "aws_scheduler_schedule" "db_backup" {
  name = "SimpicturesDbBackup"

  flexible_time_window {
    mode = "OFF"
  }

  # TODO: read the real expression and timezone off the live schedule.
  schedule_expression          = "cron(0 3 * * ? *)"
  schedule_expression_timezone = "UTC"

  target {
    arn      = aws_lambda_function.db_backup.arn
    role_arn = aws_iam_role.scheduler_db_backup.arn
    input    = jsonencode({})
  }
}
