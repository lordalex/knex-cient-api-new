Write-Host "Installing npm packages..."
npm install

Write-Host "Installing @types/node dev dependency..."
npm install --save-dev @types/node

Write-Host "Compiling TypeScript..."
npx tsc

Write-Host "Running checklogin.ps1 script..."
& "$PSScriptRoot\checklogin.ps1"

# Load environment variables from .env file
Write-Host "Loading .env variables..."
Get-Content "$PSScriptRoot/.env" | ForEach-Object {
    if ($_ -match '^([^=]+)=(.*)$') {
        $name = $Matches[1].Trim()
        $value = $Matches[2].Trim()
         if($value -match "`""){
                 $value = $value -replace '\"','"'
              }
        Write-Host "Loaded '$name' with value '$value'"
        Set-Variable -Name $name -Value $value
    }
}

Write-Host "Deploying gcloud functions..."

$privateKey = $PRIVATE_KEY
$publicKey = $PUBLIC_KEY
$serviceAccountJson = $SERVICE_ACCOUNT_JSON_W
$serviceAccountJsonBase64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($serviceAccountJson))
$BACKEND_TOKEN = $KNEX_BACKEND_TOKEN
Write-Host "$serviceAccountJsonBase64"
Write-Host "$BACKEND_TOKEN"

gcloud functions deploy api `
  --runtime nodejs20 `
  --trigger-http `
  --allow-unauthenticated  `
  --region northamerica-northeast2 `
  --gen2 `
  --region us-east1 `
  --entry-point api `
  --set-env-vars PRIVATE_KEY="$privateKey" `
  --set-env-vars PUBLIC_KEY="$publicKey" `
  --set-env-vars SERVICE_ACCOUNT_JSON="$serviceAccountJsonBase64" `
  --set-env-vars BACKEND_TOKEN="$BACKEND_TOKEN"

Write-Host "Deployment process completed."
