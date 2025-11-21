#!/bin/bash

echo "Installing npm packages..."
npm install

echo "Installing @types/node dev dependency..."
npm install --save-dev @types/node

echo "Compiling TypeScript..."
npx tsc

echo "Running checklogin.ps1 script..."
bash checklogin.sh

# Load environment variables from .env file
echo "Loading .env variables..."
while IFS= read -r line; do
  if [[ "$line" =~ ^([^=]+)=(.*)$ ]]; then
    name="${BASH_REMATCH[1]}"
    value="${BASH_REMATCH[2]}"
    name=$(echo "$name" | xargs)
    value=$(echo "$value" | xargs)
    if [[ "$value" == *'"'* ]]; then
        value=$(echo "$value" | sed 's/\\"/\"/g' | sed 's/\\n/ /g')
    fi
    echo "Loaded '$name' with value '$value'"
    export "$name"="$value"
  fi
done < "$PWD/.env"
echo "Deploying gcloud functions..."

privateKey="$PRIVATE_KEY"
publicKey="$PUBLIC_KEY"
serviceAccountJson=$(echo "$SERVICE_ACCOUNT_JSON")
serviceAccountJsonBase64=$(echo "$SERVICE_ACCOUNT_JSON" | base64 | tr -d '
')
echo "$privateKey"

gcloud functions deploy api \
  --runtime nodejs20 \
  --trigger-http \
  --allow-unauthenticated \
  --region us-east1 \
  --gen2 \
  --entry-point api \
  --set-env-vars PRIVATE_KEY="$privateKey" \
  --set-env-vars PUBLIC_KEY="$publicKey" \
  --set-env-vars SERVICE_ACCOUNT_JSON="$serviceAccountJsonBase64" \
  --set-env-vars BACKEND_TOKEN="$BACKEND_TOKEN" \
  --set-env-vars KNEX_BACKEND_TOKEN="$BACKEND_TOKEN" \
  --set-env-vars KNEX_API_URL="$KNEX_API_URL"

echo "Deployment process completed."
date

