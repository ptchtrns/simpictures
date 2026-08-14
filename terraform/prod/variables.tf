variable "region" {
  type    = string
  default = "eu-north-1"
}

variable "account_id" {
  type    = string
  default = "975050029876"
}

variable "github_repo" {
  description = "owner/name, used in the OIDC trust condition"
  type        = string
  default     = "ptchtrns/simpictures"
}

variable "cdn_domain" {
  type    = string
  default = "cdn.simpictures.com"
}

# Image tags are pushed by GitHub Actions, not Terraform. These defaults only
# matter on a create-from-scratch apply; on the real (imported) resources the
# lifecycle ignore_changes blocks keep Terraform from reverting a deploy.
variable "placeholder_image_tag" {
  type    = string
  default = "latest"
}
