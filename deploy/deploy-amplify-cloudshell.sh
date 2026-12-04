#!/usr/bin/env bash
set -euo pipefail
umask 077

# Upload the prepared ZIP and this script to AWS CloudShell before running.
# Creates a new manual-deployment app; prints only its public deployment URL.
archive=${1:-VoiceMunshi-Amplify.zip}
region=${AWS_REGION:-ap-south-1}
app_name=${AMPLIFY_APP_NAME:-voicemunshi-web}
branch=production
[[ -f "$archive" ]] || { echo "Missing ZIP: $archive" >&2; exit 1; }
command -v aws >/dev/null
command -v jq >/dev/null
command -v curl >/dev/null
aws sts get-caller-identity --region "$region" --output json >/dev/null

# Stop if an app with this name exists, rather than creating duplicate hosting.
existing=$(aws amplify list-apps --region "$region" --output json | jq -r --arg name "$app_name" '.apps[] | select(.name == $name) | .appId')
if [[ -n "$existing" ]]; then
  echo "An Amplify app named $app_name already exists (ID: $existing). Use its Deploy updates page with the ZIP, or choose a distinct AMPLIFY_APP_NAME." >&2
  exit 1
fi

task_dir=$(mktemp -d)
trap 'rm -f -- "$task_dir/create.json" "$task_dir/upload.json" "$task_dir/rules.json"; rmdir -- "$task_dir"' EXIT
cat > "$task_dir/rules.json" <<'JSON'
[
  {
    "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|mjs|png|txt|svg|woff|woff2|ttf|eot|map|json|webp|avif|webmanifest|pdf|mp3|mp4|wav|webm|ogg|xml|csv|xlsx|wasm)$)([^.]+$)/>",
    "target": "/index.html",
    "status": "200"
  }
]
JSON
aws amplify create-app --region "$region" --name "$app_name" --platform WEB \
  --custom-rules "file://$task_dir/rules.json" --output json > "$task_dir/create.json"
app_id=$(jq -r '.app.appId' "$task_dir/create.json")
domain=$(jq -r '.app.defaultDomain' "$task_dir/create.json")
echo "Created Amplify app: $app_id ($region)"
aws amplify create-branch --region "$region" --app-id "$app_id" \
  --branch-name "$branch" --stage PRODUCTION --output json >/dev/null
aws amplify create-deployment --region "$region" --app-id "$app_id" \
  --branch-name "$branch" --output json > "$task_dir/upload.json"
job_id=$(jq -r '.jobId' "$task_dir/upload.json")
upload_url=$(jq -r '.zipUploadUrl' "$task_dir/upload.json")
curl --fail --silent --show-error --retry 2 -X PUT -T "$archive" "$upload_url"
unset upload_url
aws amplify start-deployment --region "$region" --app-id "$app_id" \
  --branch-name "$branch" --job-id "$job_id" --output json >/dev/null

echo "Deployment started. App ID: $app_id; job: $job_id"
for attempt in $(seq 1 60); do
  status=$(aws amplify get-job --region "$region" --app-id "$app_id" \
    --branch-name "$branch" --job-id "$job_id" --query job.summary.status --output text)
  case "$status" in
    SUCCEED)
      echo "Frontend deployed: https://$branch.$domain"
      echo 'Send this URL back so the backend CORS origin and custom domain can be configured.'
      exit 0
      ;;
    FAILED|CANCELLED)
      echo "Deployment $status. Check the Amplify console for app $app_id." >&2
      exit 1
      ;;
  esac
  sleep 5
done
echo "Deployment is still $status. Check app $app_id in the Amplify console." >&2
exit 1
