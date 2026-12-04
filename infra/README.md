# Infrastructure

Jam Room infrastructure is managed with Terraform. The AWS environment is isolated from current Railway and Vercel production.

- [AWS migration](aws/README.md)
- Terraform stack: `infra/aws/terraform`
- AWS region: `ap-south-1`

Do not apply infrastructure or change production DNS until the migration checklist is complete and explicitly approved.
