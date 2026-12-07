variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "environment" {
  type    = string
  default = "aws-migration"
}

variable "name_prefix" {
  type    = string
  default = "jam-room"
}

variable "vpc_cidr" {
  type    = string
  default = "10.42.0.0/16"
}

variable "web_domain" {
  type        = string
  description = "Web hostname, e.g. app.example.com."
}

variable "api_domain" {
  type        = string
  description = "API hostname, e.g. api.example.com."
}

variable "certificate_arn" {
  type        = string
  description = "ACM certificate in the selected region covering web_domain and api_domain."
}

variable "web_image" {
  type        = string
  description = "Immutable ECR image URI for Next.js web."
}

variable "api_image" {
  type        = string
  description = "Immutable ECR image URI for NestJS API."
}

variable "web_desired_count" {
  type    = number
  default = 0
}

variable "api_desired_count" {
  type    = number
  default = 0
}

variable "web_cpu" {
  type    = number
  default = 512
}

variable "web_memory" {
  type    = number
  default = 1024
}

variable "api_cpu" {
  type    = number
  default = 512
}

variable "api_memory" {
  type    = number
  default = 1024
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "redis_node_type" {
  type    = string
  default = "cache.t4g.micro"
}

variable "db_deletion_protection" {
  type    = bool
  default = true
}

variable "alarm_email" {
  type        = string
  default     = ""
  description = "Optional email for CloudWatch alarm notifications."
}

variable "app_secrets" {
  type        = map(string)
  sensitive   = true
  description = "Runtime secrets map. Provide values via an untracked tfvars file or secure CI input."
  default     = {}
}
