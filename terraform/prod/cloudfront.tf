# cdn.simpictures.com -> simpictures-cdn, private bucket behind an OAC. One
# default behaviour: pictures/* and avatars/* are served identically. CORS
# headers come from the managed response headers policy, not from S3.

resource "aws_cloudfront_origin_access_control" "cdn" {
  name                              = "oac-simpictures-cdn.s3.eu-north-1.amazonaws.com-mmvzwf1p35k"
  description                       = "Created by CloudFront"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "cdn" {
  enabled         = true
  aliases         = [local.cdn_domain]
  comment         = ""
  price_class     = "PriceClass_All"
  http_version    = "http2"
  is_ipv6_enabled = true
  web_acl_id      = aws_wafv2_web_acl.cdn.arn

  origin {
    origin_id                = "simpictures-cdn.s3.eu-north-1.amazonaws.com-mmvzvpjb45i"
    domain_name              = aws_s3_bucket.this["cdn"].bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.cdn.id
  }

  default_cache_behavior {
    target_origin_id       = "simpictures-cdn.s3.eu-north-1.amazonaws.com-mmvzvpjb45i"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true

    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    origin_request_policy_id   = data.aws_cloudfront_origin_request_policy.cors_s3.id
    response_headers_policy_id = data.aws_cloudfront_response_headers_policy.simple_cors.id
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate.cdn.arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  tags = {
    Name = "SimPictures CDN"
  }
}

resource "aws_acm_certificate" "cdn" {
  provider = aws.us_east_1

  domain_name       = local.cdn_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_acm_certificate_validation" "cdn" {
  provider = aws.us_east_1

  certificate_arn         = aws_acm_certificate.cdn.arn
  validation_record_fqdns = [for r in aws_route53_record.cdn_cert_validation : r.fqdn]
}

# Console-created web ACL with the three AWS managed rule groups, count-free.
resource "aws_wafv2_web_acl" "cdn" {
  provider = aws.us_east_1

  name  = "CreatedByCloudFront-2b368861"
  scope = "CLOUDFRONT"

  default_action {
    allow {}
  }

  dynamic "rule" {
    for_each = {
      0 = "AWSManagedRulesAmazonIpReputationList"
      1 = "AWSManagedRulesCommonRuleSet"
      2 = "AWSManagedRulesKnownBadInputsRuleSet"
    }

    content {
      name     = "AWS-${rule.value}"
      priority = tonumber(rule.key)

      override_action {
        none {}
      }

      statement {
        managed_rule_group_statement {
          vendor_name = "AWS"
          name        = rule.value
        }
      }

      visibility_config {
        cloudwatch_metrics_enabled = true
        metric_name                = "AWS-${rule.value}"
        sampled_requests_enabled   = true
      }
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "CreatedByCloudFront-2b368861"
    sampled_requests_enabled   = true
  }
}
