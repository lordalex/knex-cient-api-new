#!/bin/bash
if gcloud auth list --filter=status:ACTIVE --format="value(account)" &> /dev/null; then
  # Get the active account name
  ACTIVE_ACCOUNT=$(gcloud auth list --filter=status:ACTIVE --format="value(account)")
  echo "You are logged in as: $ACTIVE_ACCOUNT"
else
  echo "You are not logged in to gcloud."
  gcloud auth application-default login
fi
projectv=$(gcloud config get-value project)
read -p "Project (default is $projectv): " projectr
if [ -n "$projectr" ];then name=$(echo "$projectr"); fi
# If the user just presses Enter, the default value is assigned
echo "($name)"
name=${name:-"$projectv"}
echo "<$name>"
gcloud config set project $name
projectv=$(gcloud config get-value project)
echo "Project is: $projectv"
exit 0

