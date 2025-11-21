@echo on

echo Installing npm packages...
npm install

echo Installing @types/node dev dependency...
npm install --save-dev @types/node

echo Compiling TypeScript...
npx tsc

echo Running checklogin.sh script (converted to batch)...
call checklogin.bat
rem ** Note: You need to convert checklogin.sh to checklogin.bat manually if it uses bash commands**

echo Deploying gcloud functions...
gcloud functions deploy api-d --runtime nodejs18 --trigger-http --allow-unauthenticated  --gen2 --entry-point api
gcloud functions deploy api --runtime nodejs18 --trigger-http --allow-unauthenticated  --gen2 --entry-point api


echo Deployment process completed.
pause
