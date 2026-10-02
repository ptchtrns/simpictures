# Both schedules invoke the maintenance Lambda through EventBridge Scheduler
# (not an EventBridge rule), each with the job it should run.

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

data "aws_iam_policy_document" "scheduler_maintenance" {
  statement {
    actions = ["lambda:InvokeFunction"]
    resources = [
      "${aws_lambda_function.maintenance.arn}:*",
      aws_lambda_function.maintenance.arn,
    ]
  }
}

resource "aws_iam_role" "scheduler_maintenance" {
  name               = "simpictures-scheduler-maintenance"
  path               = "/service-role/"
  assume_role_policy = data.aws_iam_policy_document.scheduler_assume.json
}

resource "aws_iam_role_policy" "scheduler_maintenance" {
  name   = "invoke-maintenance"
  role   = aws_iam_role.scheduler_maintenance.name
  policy = data.aws_iam_policy_document.scheduler_maintenance.json
}

# Imported as the db-backup schedule; the name is kept so it updates in place.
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
    arn      = aws_lambda_function.maintenance.arn
    role_arn = aws_iam_role.scheduler_maintenance.arn
    input    = jsonencode({ job = "backup" })

    retry_policy {
      maximum_event_age_in_seconds = 86400
      maximum_retry_attempts       = 0
    }
  }
}

# Every hourly task catches up on the next run, so a missed hour is not
# retried.
resource "aws_scheduler_schedule" "maintenance" {
  name       = "SimpicturesMaintenance"
  group_name = "default"
  state      = "ENABLED"

  schedule_expression          = "cron(0 * * * ? *)"
  schedule_expression_timezone = "UTC"

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.maintenance.arn
    role_arn = aws_iam_role.scheduler_maintenance.arn
    input    = jsonencode({ job = "hourly" })

    retry_policy {
      maximum_event_age_in_seconds = 3600
      maximum_retry_attempts       = 0
    }
  }
}
