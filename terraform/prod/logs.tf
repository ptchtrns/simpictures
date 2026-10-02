# Lambda and the awslogs driver create these on first write, without any
# retention. 30 days is the one deliberate change on import.
resource "aws_cloudwatch_log_group" "this" {
  for_each = local.log_groups

  name              = each.value
  retention_in_days = local.log_retention_days
}
