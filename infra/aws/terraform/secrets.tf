resource "aws_secretsmanager_secret" "runtime" {
  name                    = "${local.name}/runtime"
  recovery_window_in_days = 7
}

resource "aws_secretsmanager_secret_version" "runtime" {
  secret_id     = aws_secretsmanager_secret.runtime.id
  secret_string = jsonencode(merge({
    DATABASE_URL       = "postgresql://jam_admin:${urlencode(random_password.database.result)}@${aws_db_instance.postgres.address}:5432/jam_room?schema=public"
    REDIS_URL          = "rediss://:${random_password.redis.result}@${aws_elasticache_replication_group.redis.primary_endpoint_address}:6379"
    JWT_ACCESS_SECRET  = random_password.jwt_access.result
    JWT_REFRESH_SECRET = random_password.jwt_refresh.result
    MUSIC_STORAGE_DIR  = "/tmp/music"
    S3_MEDIA_BUCKET    = aws_s3_bucket.media.bucket
    AWS_REGION         = var.aws_region
    WEB_URL            = local.web_origin
    CORS_ORIGINS       = local.web_origin
    NODE_ENV           = "production"
    API_PORT           = "4000"
    API_REPLICAS       = "1"
    SPOTIFY_MARKET     = "PK"
  }, var.app_secrets))
}
