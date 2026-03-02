#!/bin/bash

echo "Running checklogin.ps1 script..."
bash checklogin.sh

echo "Building functions..."
(cd functions && npm install && npm run build)

# Load environment variables from .env file
echo "Loading .env variables..."
while IFS= read -r line; do
  if [[ "$line" =~ ^([^=]+)=(.*)$ ]]; then
    name="${BASH_REMATCH[1]}"
    value="${BASH_REMATCH[2]}"
    if [[ "$value" == *'"'* ]]; then
        value=$(echo "$value" | sed 's/\\"/\"/g' | sed 's/\\n/ /g')
    fi
    echo "Loaded '$name' with value '$value'"
    export "$name"="$value"
  fi
done < "$PWD/functions/.env"
echo "Deploying gcloud functions..."

privateKey="$PRIVATE_KEY"
publicKey="$PUBLIC_KEY"
serviceAccountJson=$(echo "$SERVICE_ACCOUNT_JSON")
serviceAccountJsonBase64=$(echo "$SERVICE_ACCOUNT_JSON" | base64 | tr -d '
')
echo "$privateKey"
echo "$KNEX_API_KEY"
gcloud functions deploy api \
  --runtime nodejs20 \
  --trigger-http \
  --allow-unauthenticated \
  --region us-east1 \
  --gen2 \
  --entry-point api \
  --source ./functions \
  --set-env-vars PRIVATE_KEY="$privateKey" \
  --set-env-vars PUBLIC_KEY="$publicKey" \
  --set-env-vars SERVICE_ACCOUNT_JSON="$serviceAccountJsonBase64" \
  --set-env-vars BACKEND_TOKEN="$BACKEND_TOKEN" \
  --set-env-vars KNEX_BACKEND_TOKEN="$BACKEND_TOKEN" \
  --set-env-vars KNEX_API_URL="$KNEX_API_URL" \
  --set-env-vars KNEX_API_KEY="$KNEX_API_KEY"

echo "Deployment process completed."
date
