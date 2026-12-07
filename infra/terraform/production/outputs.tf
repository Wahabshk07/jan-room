output "api_load_balancer_dns" {
  value       = aws_lb.api.dns_name
  description = "Configure a DNS alias for the API hostname after certificate validation."
}

output "ecr_repository_url" {
  value = aws_ecr_repository.api.repository_url
}

output "media_bucket_name" {
  value = aws_s3_bucket.media.bucket
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "ecs_service_name" {
  value = aws_ecs_service.api.name
}
