# The whole zone is managed here. Only cdn.* points at AWS; the apex and www
# go to Vercel, the rest is mail (Purelymail, Brevo, ZeptoMail) and identity.

resource "aws_route53_zone" "main" {
  name    = local.domain
  comment = ""
}

resource "aws_route53_record" "cdn" {
  zone_id = aws_route53_zone.main.zone_id
  name    = local.cdn_domain
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.cdn.domain_name
    zone_id                = aws_cloudfront_distribution.cdn.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "cdn_cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.cdn.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      record = dvo.resource_record_value
      type   = dvo.resource_record_type
    }
  }

  zone_id = aws_route53_zone.main.zone_id
  name    = each.value.name
  type    = each.value.type
  ttl     = 300
  records = [each.value.record]
}

locals {
  # Plain (non-alias) records, keyed "name/type". TXT values are given without
  # the outer quotes; the provider adds them.
  dns_records = {
    "simpictures.com/A" = {
      ttl     = 60
      records = ["216.198.79.1"]
    }
    "simpictures.com/CAA" = {
      ttl = 60
      records = [
        "0 issue \"amazonaws.com\"",
        "0 issue \"awstrust.com\"",
        "0 issue \"amazontrust.com\"",
        "0 issue \"amazon.com\"",
        "0 issue \"pki.goog\"",
        "0 issue \"sectigo.com\"",
        "0 issue \"letsencrypt.org\"",
      ]
    }
    "simpictures.com/MX" = {
      ttl     = 60
      records = ["10 mailserver.purelymail.com."]
    }
    "simpictures.com/TXT" = {
      ttl = 60
      records = [
        "purelymail_ownership_proof=1a37e3c37db23a8d921f03150a0b83174b12fbf42483bfa1ffe9d716d2ccbd1c37e7b4bb4761b2e2cafd66ec6a5f716b3ce438bc0bd225ca074b4cd00357aa84",
        "v=spf1 include:_spf.purelymail.com ~all",
        "google-site-verification=fBOesuZ74_OqkB6BV6MduyqIBEU2qWWjUQZzDcx0du4",
      ]
    }
    "_atproto.simpictures.com/TXT" = {
      ttl     = 60
      records = ["did=did:plc:kgeom42pug3bvuegdp3db4sn"]
    }
    "_dmarc.simpictures.com/TXT" = {
      ttl     = 60
      records = ["v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com"]
    }
    # Truncated value, most likely a botched paste. Harmless, since Purelymail
    # signs with its own selectors below.
    "mail._domainkey.simpictures.com/TXT" = {
      ttl     = 60
      records = ["k=rs"]
    }
    "purelymail1._domainkey.simpictures.com/CNAME" = {
      ttl     = 60
      records = ["key1.dkimroot.purelymail.com."]
    }
    "purelymail2._domainkey.simpictures.com/CNAME" = {
      ttl     = 60
      records = ["key2.dkimroot.purelymail.com."]
    }
    "purelymail3._domainkey.simpictures.com/CNAME" = {
      ttl     = 60
      records = ["key3.dkimroot.purelymail.com."]
    }
    "news.simpictures.com/TXT" = {
      ttl     = 300
      records = ["brevo-code:efe175c7d8f5e6e562287c85db1b946d"]
    }
    "_dmarc.news.simpictures.com/TXT" = {
      ttl     = 300
      records = ["v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com"]
    }
    "brevo1._domainkey.news.simpictures.com/CNAME" = {
      ttl     = 300
      records = ["b1.news-simpictures-com.dkim.brevo.com"]
    }
    "brevo2._domainkey.news.simpictures.com/CNAME" = {
      ttl     = 300
      records = ["b2.news-simpictures-com.dkim.brevo.com"]
    }
    "4163543._domainkey.notify.simpictures.com/TXT" = {
      ttl     = 300
      records = ["k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCENBnhr5ob2yARolp9jvmkVGy78hp1yIkAKGjKX/36E54J7a3xwqy+fI2MsIBKt0oz/RIwkmVgPPVptQxDhKPxGH5cjgHoqbovAXeRIUG8CJfsJjt0XIQ0IWoXWWLFtzozR6oOb3pfYAathicyoUnrLQh0MM7YNxMKSgNEKV3UCQIDAQAB"]
    }
    "bounce-zem.notify.simpictures.com/CNAME" = {
      ttl     = 300
      records = ["cluster89.zeptomail.eu"]
    }
    "testapp.simpictures.com/CNAME" = {
      ttl     = 300
      records = ["ae3ef07081f9a397.vercel-dns-016.com."]
    }
    "www.simpictures.com/CNAME" = {
      ttl     = 60
      records = ["ae3ef07081f9a397.vercel-dns-016.com."]
    }
  }
}

resource "aws_route53_record" "this" {
  for_each = local.dns_records

  zone_id = aws_route53_zone.main.zone_id
  name    = split("/", each.key)[0]
  type    = split("/", each.key)[1]
  ttl     = each.value.ttl
  records = each.value.records
}
