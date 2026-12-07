# Infrastructure

Infrastructure definitions are managed as code and must remain isolated from application runtime changes.

## Areas

- [Terraform](terraform/README.md) — AWS infrastructure for an independently validated Jam Room deployment.

## Change workflow

1. Work on a feature branch and open a pull request to `production`.
2. Run formatting and validation in CI.
3. Review the Terraform plan and estimated AWS costs before any apply.
4. Never apply infrastructure changes to production without explicit approval.
