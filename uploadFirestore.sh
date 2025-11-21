#!/bin/bash

# Set the URL for the API endpoint
API_URL="https://northamerica-northeast2-knex-client24.cloudfunctions.net/api/insert"

# Read the JSON file
JSON_FILE="t.json"

# Set your idToken for authentication
ID_TOKEN="eyJhbGciOiJSUzI1NiIsImtpZCI6ImNjNWU0MTg0M2M1ZDUyZTY4ZWY1M2UyYmVjOTgxNDNkYTE0NDkwNWUiLCJ0eXAiOiJKV1QifQ.eyJuYW1lIjoiR2VyYXJkbyBSb2phcyIsInBpY3R1cmUiOiJodHRwczovL2xoMy5nb29nbGV1c2VyY29udGVudC5jb20vYS9BQ2c4b2NKUm9iVEdIbGJmaU1EMTM0SFhPUlJfdkw2bGtIWEpyaEQ2aFduUUtzeVBMTVpiaEE9czk2LWMiLCJpc3MiOiJodHRwczovL3NlY3VyZXRva2VuLmdvb2dsZS5jb20va25leC1jbGllbnQyNCIsImF1ZCI6ImtuZXgtY2xpZW50MjQiLCJhdXRoX3RpbWUiOjE3MjUzNTE4MjEsInVzZXJfaWQiOiJGV082cjBuc3hoaEJGdE5MOUdZOWp6U2ZWNWYyIiwic3ViIjoiRldPNnIwbnN4aGhCRnROTDlHWTlqelNmVjVmMiIsImlhdCI6MTcyNTM1ODQyMywiZXhwIjoxNzI1MzYyMDIzLCJlbWFpbCI6ImdlcmFyZG8ucm9qYXNAbG9yZGFsZXhhbmQuY28iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwiZmlyZWJhc2UiOnsiaWRlbnRpdGllcyI6eyJnb29nbGUuY29tIjpbIjEwNzU4NzE3MDIzMTk2MTQ3Mjk5NSJdLCJlbWFpbCI6WyJnZXJhcmRvLnJvamFzQGxvcmRhbGV4YW5kLmNvIl19LCJzaWduX2luX3Byb3ZpZGVyIjoiZ29vZ2xlLmNvbSJ9fQ.FovNDW5wUsc9WiY6JMBQD38pUo2KbYijb3PjZlhZ6EL0HKCp-PwD7nexWGiN1AcoIgs_qnVqDylKG16sl0UsuwsSMIbcuurUHUc6Fs9gtMpoqAuVjeUkAqFfFyKN2AB0lur9TSMMRM1-1XRy-z3So-V8TU2Pm9_OGmeSrVaDHWSUT0M15CYpsjdT9xrLOcC8s_MFEGdd39547Yky40X89cI2AaJV91KlEiMZrCluld1HvlAiq2E6FTgSwe5JFbdWze3kB901Jxiv509i1ryZLBCvfE2ocSfWqY6fNLa9AOzdNOGrxdLk-qpfWRSJI213izrx0KcwXacuDW16DYRXpg"
# Function to insert data into the API
insert_data() {
    local instance=$1
    local modelName=$2
    # Remove the id, created_at, and updated_at fields
    #data=$(echo "$instance" | jq 'del(.id)' ) #, .created_at, .updated_at)')
    data=$(echo "$instance")
    datav="\"modelName\": \"$modelName\", \"insData\": $instance"
    echo ">>>" $datav
    # Construct the JSON payload with idToken and data
    payload=$(echo '{"idToken": "'$ID_TOKEN'", "data": { '$datav' }}')
    # Make a POST request to the API
    ret=$(echo curl -X POST -H \"Content-Type: application/json\" -L \"$API_URL\" -d \'$payload\')
echo "$ret"
    echo "$ret" | bash
}

# Loop through each type of data in the JSON file
for key in $(jq -r 'keys_unsorted[]' "$JSON_FILE"); do
    echo "Processing $key instances..."
    
    # Loop through each instance under the current key
IFS=';
'
    for instance in $(jq -c ".$key[]" "$JSON_FILE"); do
	[ -n "$instance" ] && [ -n "$key" ] && insert_data "$instance" "$key"
	if [ -n "$1" ];then break; fi
    done
done

echo "All data inserted successfully."
