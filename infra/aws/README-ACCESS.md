# AWS account access setup (root user)

Use the AWS root user only to secure the account and create an administrator identity. Do not create root access keys and do not share root credentials.

1. Sign in to AWS Console as root using your own browser.
2. Enable MFA on the root user.
3. In IAM Identity Center, enable the service and create a user for yourself.
4. Create an administrative permission set for initial infrastructure setup and assign it to your account.
5. Sign out of root and use the Identity Center access portal for daily work.
6. For GitHub Actions, create a separate deployment role trusted by GitHub OIDC with repository and branch/environment conditions. Do not create long-lived IAM user access keys.
7. Restrict the deployment role to ECR push and ECS deployment permissions; Terraform provisioning should use a separate operator role and require human review.

The first Terraform apply requires broad resource provisioning permissions. Keep those credentials local to your secured workstation/session; never add them to repository files or GitHub secrets. Later CI deployments should use OIDC.
