output "env" {
  description = "Values for apps/web/.env and the Lambda dev servers."
  value = {
    AWS_ENDPOINT_URL               = var.ministack_endpoint
    NEXT_PUBLIC_CDN_BASE_URL       = "${var.ministack_endpoint}/${aws_s3_bucket.this["cdn"].bucket}"
    DISCORD_SERVICE_QUEUE_URL      = aws_sqs_queue.discord_bot.url
    IMAGE_PROCESS_LAMBDA_ARN       = aws_lambda_function.this["image_process"].arn
    GDPR_EXPORT_LAMBDA_ARN         = aws_lambda_function.this["gdpr_export"].arn
    CLOUDFRONT_CDN_DISTRIBUTION_ID = aws_cloudfront_distribution.cdn.id
  }
}
