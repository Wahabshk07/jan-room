variable "aws_region" {
  description = "AWS region for the isolated Jam Room environment."
  type        = string
  default     = "ap-south-1"
}

variable "environment" {
  type    = string
  default = "aws-validation"
}

variable "vpc_cidr" {
  type    = string
  default = "10.40.0.0/16"
}

variable "web_origin" {
  description = "Exact Vercel web origin allowed to call this API, e.g. https://jam-room.vercel.app."
  type        = string
}

variable "certificate_arn" {
  description = "ACM certificate ARN for the API hostname in this AWS region."
  type        = string
}

variable "api_image" {
  description = "Full ECR image URI for the Jam Room API container."
  type        = string
}

variable "resend_api_key" {
  description = "Resend API key required by the production API."
  type        = string
  sensitive   = true
}

variable "api_port" {
  type    = number
  default = 4000
}

variable "api_cpu" {
  type    = number
  default = 512
}

variable "api_memory" {
  type    = number
  default = 1024
}

variable "api_desired_count" {
  type    = number
  default = 1
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "redis_node_type" {
  type    = string
  default = "cache.t4g.micro"
}

variable "allowed_api_cidrs" {
  description = "Client CIDRs allowed to reach the HTTPS API load balancer."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}
