# Jam Room on AWS

This is a clean AWS deployment foundation. It does not import, mutate, or depend on existing Railway or Vercel resources.

## Target architecture

- Route 53 (optional DNS), ACM TLS certificates, internet-facing ALB.
- ECS Fargate services for the Next.js web app and NestJS API.
- ECR repositories and GitHub Actions OIDC for image publishing and deployments.
- RDS PostgreSQL and ElastiCache Redis in private subnets.
- S3 private media bucket with encryption, versioning, and public-access blocking.
- Secrets Manager, CloudWatch logs/alarms, and ECS deployment circuit breakers.
- One NAT Gateway for private workloads to reach external music/email APIs. NAT Gateway has ongoing hourly and data-processing charges.

## Safe rollout

1. Configure a dedicated IAM identity in AWS; never use root access keys.
2. Bootstrap the remote Terraform state bucket with the script in `scripts/bootstrap-state.sh`.
3. Copy `terraform/backend.hcl.example` to an untracked `backend.hcl`.
4. Run Terraform init, fmt, validate and plan. The initial ECS service desired counts are zero; no application task starts until a valid image is published and counts are explicitly enabled.
5. Build/push images to ECR and deploy to the isolated AWS environment.
6. Configure runtime secrets, verify database migrations, media access, provider integrations and end-to-end behavior.
7. Export and restore Railway database/media data only after a rehearsed backup/restore test.
8. Cut over DNS only with explicit approval and a tested rollback.

## Required values

- AWS account ID and role for GitHub OIDC.
- API and web domain names (or temporary ALB hostnames).
- ACM certificate ARN covering both domains in `ap-south-1`.
- Web origin, API URL and required application secrets.
- Existing provider credentials (Spotify, YouTube, Audius, Resend) entered into Secrets Manager, never committed.
- Terraform backend bucket name.

## Important app integration work

The current API expects `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `RESEND_API_KEY`, provider variables and `CORS_ORIGINS`. The API currently stores uploaded music under `MUSIC_STORAGE_DIR`; S3-backed upload/download code and IAM permissions must be implemented and tested before migrating user uploads. Do not point the existing production API at this new database or Redis.

The current API Dockerfile runs Prisma migrations on container startup. Before production AWS deployment, move migration execution into a one-off ECS task in the deployment workflow so multiple task replacements cannot race migrations.

## Cost and availability

This baseline is not free-tier guaranteed. ALB, NAT Gateway, Fargate, RDS, ElastiCache, S3, ECR, Secrets Manager, CloudWatch and transfer incur charges. RDS and Redis start single-AZ/single-node to keep initial costs bounded; enable Multi-AZ, replicas and autoscaling after load testing. Review the AWS Pricing Calculator before apply.

## Validation

```sh
terraform -chdir=infra/aws/terraform fmt -check -recursive
terraform -chdir=infra/aws/terraform init -backend=false
terraform -chdir=infra/aws/terraform validate
```
