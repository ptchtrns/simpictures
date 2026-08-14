# Only the live distribution is modelled: E26Q97HTEBOI4M, cdn.simpictures.com,
# origin simpictures-cdn.
#
# The other five distributions in the account (E1RCGLP0E9XVQX, E2NLHXE0AT83D2,
# E3H3TFPPGUVUZ, E5WMZ1VRPSJP7, E3NAPLG0YZ945T) point at buckets that no longer
# exist and are left unmanaged by decision — delete them by hand.

resource "aws_cloudfront_distribution" "cdn" {
  enabled = true
  aliases = [var.cdn_domain]

  origin {
    domain_name = "${local.buckets.cdn}.s3.${var.region}.amazonaws.com"
    origin_id   = "s3-${local.buckets.cdn}"

    # TODO: the live distribution's origin access config is unknown to this
    # draft — it is either a legacy OAI or an OAC. Read it off the real
    # distribution before applying; guessing here would break the CDN.
    #
    # origin_access_control_id = aws_cloudfront_origin_access_control.cdn.id
  }

  default_cache_behavior {
    target_origin_id       = "s3-${local.buckets.cdn}"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]

    # TODO: read the real cache policy / TTLs off the distribution.
    cache_policy_id = "658327ea-f89d-4fab-a63d-7e88639e58f6" # Managed-CachingOptimized
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    # TODO: the real ACM cert ARN (us-east-1) for cdn.simpictures.com.
    # cloudfront_default_certificate = true would drop the custom domain.
    acm_certificate_arn      = "TODO"
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  lifecycle {
    prevent_destroy = true
  }
}
