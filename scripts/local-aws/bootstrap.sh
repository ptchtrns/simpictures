#!/usr/bin/env bash
#
# Creates the S3 buckets, SQS queues and SSM parameters the app expects, inside
# the local MiniStack container. Safe to re-run.
#
# Bucket and queue names are not configurable: they are hardcoded in the app
# (apps/web/src/services/presignedUrl.service.ts, profile.service.ts,
# removeSubmission.service.ts).

set -euo pipefail

ENDPOINT="${AWS_ENDPOINT_URL:-http://localhost:4566}"
REGION="${AWS_REGION:-eu-north-1}"

export AWS_ACCESS_KEY_ID="${AWS_ACCESS_KEY_ID:-test}"
export AWS_SECRET_ACCESS_KEY="${AWS_SECRET_ACCESS_KEY:-test}"
export AWS_REGION="$REGION"

if ! command -v aws >/dev/null 2>&1; then
  echo "aws CLI not found. Either install it, or run this script through Docker:"
  echo "  docker run --rm --network host -v \"\$PWD:/work\" -w /work \\"
  echo "    --entrypoint bash amazon/aws-cli scripts/local-aws/bootstrap.sh"
  exit 1
fi

aws() { command aws --endpoint-url "$ENDPOINT" "$@"; }

echo "Waiting for MiniStack at $ENDPOINT ..."
for _ in $(seq 1 30); do
  if curl -sf "$ENDPOINT/_ministack/health" >/dev/null 2>&1; then break; fi
  sleep 1
done

# --- S3 ----------------------------------------------------------------------
for bucket in simpictures-uploads-dev simpictures-processed simpictures-cdn; do
  if aws s3api head-bucket --bucket "$bucket" >/dev/null 2>&1; then
    echo "bucket $bucket already exists"
  else
    aws s3api create-bucket \
      --bucket "$bucket" \
      --create-bucket-configuration "LocationConstraint=$REGION" >/dev/null
    echo "created bucket $bucket"
  fi
done

# The browser POSTs directly to the uploads bucket using a presigned POST, so
# the emulator needs CORS just like the real bucket does.
aws s3api put-bucket-cors --bucket simpictures-uploads-dev --cors-configuration '{
  "CORSRules": [
    {
      "AllowedHeaders": ["*"],
      "AllowedMethods": ["POST", "PUT", "GET", "HEAD"],
      "AllowedOrigins": ["http://localhost:3000"],
      "ExposeHeaders": ["ETag", "Location"]
    }
  ]
}' >/dev/null
echo "configured CORS on simpictures-uploads-dev"

# --- SQS ---------------------------------------------------------------------
for queue in simpictures-discord-bot-dev simpictures-discord-bot-dev-dlq; do
  aws sqs create-queue --queue-name "$queue" >/dev/null
  echo "created queue $queue"
done

# --- SSM ---------------------------------------------------------------------
# Only what functions/gdpr-export reads at runtime. Values are throwaway.
put_param() {
  aws ssm put-parameter --name "$1" --value "$2" --type "$3" --overwrite >/dev/null
  echo "put parameter $1"
}

put_param /simpictures/DATABASE_URL \
  "postgresql://user:password@host.docker.internal:3001/simpictures" SecureString
put_param /simpictures/INGEST_KEY "dev-ingest-key" SecureString
put_param /simpictures/WEBSITE_BASE_URL_PROD "http://localhost:3000" String
put_param /simpictures/DB_BACKUP_BUCKET "simpictures-processed" String

echo
echo "Done. Point the app at the emulator with:"
echo "  AWS_ENDPOINT_URL=$ENDPOINT"
echo
echo "Not wired up by this script:"
echo "  - Lambda functions (need images built first; see README)"
echo "  - the S3 -> image-process notification, which depends on those Lambdas"
