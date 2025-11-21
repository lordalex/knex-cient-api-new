@echo on

echo Checking gcloud login status...
gcloud auth list --filter=status:ACTIVE --format="value(account)" 
rem > nul 2>&1
if %errorlevel% equ 0 (
    echo Get the active account name
    for /f "delims=" %%a in ('gcloud auth list --filter=status:ACTIVE --format="value(account)"') do set ACTIVE_ACCOUNT=%%a
    echo You are logged in as: %ACTIVE_ACCOUNT%
) else (
    echo You are not logged in to gcloud.
    gcloud auth application-default login
)


echo Getting default project... 
for /f "delims=" %%a in ('gcloud config get-value project') do set projectv=%%a
set projectr=

echo Project (default is %projectv%):
set /p projectr=
if not "%projectr%"=="" (
    set name=%projectr%
) else (
    set name=%projectv%
)

echo (%name%)
echo <%name%>
gcloud config set project %name%
for /f "delims=" %%a in ('gcloud config get-value project') do set projectv=%%a
echo Project is: %projectv%

exit 0
