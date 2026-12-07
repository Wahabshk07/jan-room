#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:=ap-south-1}"
: "${STATE_BUCKET:?Set STATE_BUCKET to a globally unique bucket name}"
ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
printf 'Bootstrapping Terraform state bucket %s in account %s (%s)\n' "$STATE_BUCKET" "$ACCOUNT_ID" "$AWS_REGION"

if aws s3api head-bucket --bucket "$STATE_BUCKET" 2>/dev/null; then
  echo "Bucket already exists and is accessible; refusing to change its ownership or settings."
  exit 1
fi

aws s3api create-bucket --bucket "$STATE_BUCKET" --region "$AWS_REGION" --create-bucket-configuration LocationConstraint="$AWS_REGION"
aws s3api put-public-access-block --bucket "$STATE_BUCKET" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api put-bucket-versioning --bucket "$STATE_BUCKET" --versioning-configuration Status=Enabled
aws s3api put-bucket-encryption --bucket "$STATE_BUCKET" --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"},"BucketKeyEnabled":true}]}'
aws s3api put-bucket-ownership-controls --bucket "$STATE_BUCKET" --ownership-controls 'Rules=[{ObjectOwnership=BucketOwnerEnforced}]'
aws s3api put-bucket-tagging --bucket "$STATE_BUCKET" --tagging 'TagSet=[{Key=Application,Value=jam-room},{Key=Purpose,Value=terraform-state},{Key=ManagedBy,Value=bootstrap-script}]'
echo "State bucket ready. Configure backend.hcl with this bucket and run terraform init."
