# Terraform

Terraform provisions the optional AWS environment alongside the existing Railway API and Vercel web app.

## Environments

- [Production-shaped AWS environment](production/README.md)

## Safety

- No resources are created by CI.
- Terraform apply is deliberately not automated.
- State must use a private, versioned, encrypted S3 bucket with native S3 lockfiles.
- Protect state and secret values as production credentials.
