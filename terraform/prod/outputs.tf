output "cdn_distribution_id" {
  value = aws_cloudfront_distribution.cdn.id
}

output "discord_bot_queue_url" {
  value = aws_sqs_queue.discord_bot.url
}

output "image_process_lambda_arn" {
  value = aws_lambda_function.image_process.arn
}

output "gdpr_export_lambda_arn" {
  value = aws_lambda_function.gdpr_export.arn
}

output "maintenance_lambda_arn" {
  value = aws_lambda_function.maintenance.arn
}

output "deploy_role_arn" {
  value = aws_iam_role.deploy.arn
}
