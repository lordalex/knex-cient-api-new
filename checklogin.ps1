Write-Host "Checking gcloud login status..."

$gcloudAuth = gcloud auth list --filter="status:ACTIVE" --format="value(account)" 2>$null
if ($gcloudAuth) {
    Write-Host "You are logged in as: $gcloudAuth"
} else {
    Write-Host "You are not logged in to gcloud."
    gcloud auth application-default login
}

Write-Host "Getting default project..."
$projectv = gcloud config get-value project
$projectr = Read-Host "Project (default is $projectv)"
if ($projectr) {
    $name = $projectr
} else {
    $name = $projectv
}

Write-Host "($name)"
Write-Host "<$name>"
gcloud config set project $name

$projectv = gcloud config get-value project
Write-Host "Project is: $projectv"

exit 0
