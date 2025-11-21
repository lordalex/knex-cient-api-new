npm run build
gcloud config set functions/region northamerica-northeast2
gcloud functions deploy api --entry-point api --gen2 --runtime nodejs20 --trigger-http --allow-unauthenticated

