# db-backup fires twice a day through EventBridge Scheduler (not an
# EventBridge rule). The role and policy are the console's auto-generated ones.

data "aws_iam_policy_document" "scheduler_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["scheduler.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [local.account_id]
    }
  }
}

resource "aws_iam_role" "scheduler_db_backup" {
  name               = "Amazon_EventBridge_Scheduler_LAMBDA_e6aa1db85e"
  path               = "/service-role/"
  assume_role_policy = data.aws_iam_policy_document.scheduler_assume.json
}

data "aws_iam_policy_document" "scheduler_db_backup" {
  statement {
    actions = ["lambda:InvokeFunction"]
    resources = [
      "${aws_lambda_function.db_backup.arn}:*",
      aws_lambda_function.db_backup.arn,
    ]
  }
}

resource "aws_iam_policy" "scheduler_db_backup" {
  name   = "Amazon-EventBridge-Scheduler-Execution-Policy-a87b1d7b-4370-45c7-875c-f389e37b9a33"
  path   = "/service-role/"
  policy = data.aws_iam_policy_document.scheduler_db_backup.json
}

resource "aws_iam_role_policy_attachment" "scheduler_db_backup" {
  role       = aws_iam_role.scheduler_db_backup.name
  policy_arn = aws_iam_policy.scheduler_db_backup.arn
}

resource "aws_scheduler_schedule" "db_backup" {
  name        = "SimpicturesDbBackup"
  group_name  = "default"
  description = ""
  state       = "ENABLED"

  schedule_expression          = "cron(0 0,12 * * ? *)"
  schedule_expression_timezone = "UTC"

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.db_backup.arn
    role_arn = aws_iam_role.scheduler_db_backup.arn

    retry_policy {
      maximum_event_age_in_seconds = 86400
      maximum_retry_attempts       = 0
    }
  }
}
