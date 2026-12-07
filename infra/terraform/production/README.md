# AWS environment

This stack defines an isolated AWS deployment target. It does not connect to or modify Railway, Vercel, or their production data.

## Resources

- VPC with public application/load-balancer subnets and private data subnets across two availability zones.
- HTTPS Application Load Balancer and one-replica ECS Fargate API service.
- Private encrypted PostgreSQL RDS and Redis replication group.
- Private S3 media bucket, ECR repository, Secrets Manager runtime secret and CloudWatch logs/alarms.

## Prerequisites before apply

1. An AWS account and an IAM identity with least-privilege permissions for this stack.
2. A registered API domain and ACM certificate in the same AWS region. Set `certificate_arn`.
3. A Vercel web origin in `web_origin`.
4. The production Resend API key supplied as a sensitive Terraform variable.
5. A container image URI in ECR supplied as `api_image`.
6. An encrypted, versioned S3 backend bucket created separately. Configure `backend.hcl` from `backend.hcl.example`.

The first apply creates ECR and the rest of the stack together. Push the API image to the created ECR repository and apply again if ECS cannot start the image on the first pass.

## Validate without AWS credentials

```bash
terraform fmt -check -recursive
terraform -chdir=infra/terraform/production init -backend=false
terraform -chdir=infra/terraform/production validate
```

## Plan and apply

After the backend bucket and AWS credentials are configured:

```bash
terraform -chdir=infra/terraform/production init -backend-config=backend.hcl
terraform -chdir=infra/terraform/production plan -out=tfplan
terraform -chdir=infra/terraform/production apply tfplan
```

Review the plan and cost estimate before applying. Never commit `backend.hcl`, `*.tfvars`, state files, plans, or credentials.

## Cost and operational notes

This is a continuously running baseline, not a free-tier guarantee. ALB, ECS, RDS, ElastiCache, ECR, S3, Secrets Manager, logs, data transfer and backups can incur charges. The stack deliberately uses one NAT-free public ECS subnet tier with strict security groups, private data subnets, one API task, single-AZ database/cache defaults, and encrypted storage to avoid unnecessary baseline costs. Review regional pricing and increase redundancy only after testing.

The ALB is HTTPS-only. Do not point Vercel at the AWS API until the certificate, DNS, CORS, auth, database migration, provider secrets, and end-to-end tests have been verified. This Terraform stack does not migrate Railway data or switch DNS.
