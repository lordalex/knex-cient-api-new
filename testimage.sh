#!/bin/bash

if [ -z "$1" ]; then
  echo "Image name is required."
  echo "Usage: $0 <image>"
  exit 1
fi

if [ -z "$2" ]; then
  echo "mimeType is required."
  echo "Usage: $0 <image> <mimeType>"
  exit 1
fi

# Convert the $1 image to base64 and save it to cat_base64.txt
base64 $1  | tr -d '
' > cat_base64.txt

# Read the base64 data from the file
base64_image_data=$(cat cat_base64.txt)

# Send a POST request to the API endpoint with the base64 image data
echo -n '{"mimeType": "$2", "imageData": "' > payload.json
cat cat_base64.txt >> payload.json
echo '"}' >> payload.json

# Send a POST request to the API endpoint with the JSON payload using --data-binary
curl -X POST https://northamerica-northeast2-knex-client24.cloudfunctions.net/api/generate-car-details \
-H "Content-Type: application/json" \
--data-binary @payload.json
