variable "ministack_endpoint" {
  description = "MiniStack URL as seen from the machine running Terraform."
  type        = string
  default     = "http://localhost:4566"
}

variable "web_origin" {
  description = "Origin of the Next.js dev server, for bucket CORS."
  type        = string
  default     = "http://localhost:3000"
}

# Local Lambda dev servers. MiniStack forwards each invocation as an HTTP POST
# to these URLs, so the handlers run on the host under tsx with hot reload
# instead of inside an arm64 container image. From inside the MiniStack
# container the host is host.docker.internal.
variable "lambda_proxy_urls" {
  type = map(string)
  default = {
    image_process = "http://host.docker.internal:9001/invoke"
    gdpr_export   = "http://host.docker.internal:9002/invoke"
    maintenance   = "http://host.docker.internal:9003/invoke"
  }
}

# Throwaway values the functions read from SSM at startup. Only INGEST_KEY has
# to agree with apps/web/.env.
variable "ssm_secure" {
  type = map(string)
  default = {
    DATABASE_URL = "postgresql://user:password@localhost:3001/simpictures"
    INGEST_KEY   = "dev-ingest-key"
  }
}
